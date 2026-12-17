// Minimal PostgREST-shaped adapter over the isolated PGlite database.
// The production service still executes its actual SQL RPCs and triggers.
export function sqlAdapter(db) {
  const normalize = value => JSON.parse(JSON.stringify(value))
  const sqlValue = v => v && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : v
  const identifier = name => '"' + name.replaceAll('"', '""') + '"'
  class Query {
    constructor(name) { this.name = identifier(name); this.filters = []; this.fields = '*'; this.operation = 'read' }
    select(fields = '*') { this.fields = fields; return this }
    eq(k, v) { this.filters.push(r => r[k] === v); return this }
    neq(k, v) { this.filters.push(r => r[k] !== v); return this }
    in(k, v) { this.filters.push(r => v.includes(r[k])); return this }
    is(k, v) { this.filters.push(r => r[k] === v); return this }
    not(k, _op, v) { this.filters.push(r => r[k] !== v); return this }
    lt(k, v) { this.filters.push(r => r[k] < v); return this }
    gt(k, v) { this.filters.push(r => r[k] > v); return this }
    gte(k, v) { this.filters.push(r => r[k] >= v); return this }
    or() { return this }
    order() { return this }
    limit(n) { this.max = n; return this }
    single() { this.scalar = true; return this }
    maybeSingle() { this.scalar = true; return this }
    insert(fields) { this.operation = 'insert'; this.values = fields; return this }
    update(fields) { this.operation = 'update'; this.values = fields; return this }
    delete() { this.operation = 'delete'; return this }
    upsert(fields, config = {}) { this.operation = 'insert'; this.values = fields; this.conflict = config.onConflict || 'user_id'; this.ignore = config.ignoreDuplicates; return this }
    then(resolve, reject) { return this.execute().then(resolve, reject) }
    async execute() {
      try {
        let rows = []
        if (this.operation === 'insert') {
          const columns = Object.keys(this.values)
          const conflict = this.conflict ? ' on conflict (' + this.conflict.split(',').map(identifier).join(',') + ') ' + (this.ignore ? 'do nothing' : 'do update set ' + columns.map(k => identifier(k) + '=excluded.' + identifier(k)).join(',')) : ''
          rows = (await db.query('insert into public.' + this.name + '(' + columns.map(identifier).join(',') + ') values(' + columns.map((_, n) => '$' + (n + 1)).join(',') + ')' + conflict + ' returning *', columns.map(k => sqlValue(this.values[k])))).rows
        } else {
          const source = normalize((await db.query('select * from public.' + this.name + ' order by 1')).rows).filter(r => this.filters.every(f => f(r))).slice(0, this.max ?? Infinity)
          if (this.operation === 'read') rows = source
          else {
            for (const row of source) {
              const primary = Object.hasOwn(row, 'id') ? 'id' : Object.hasOwn(row, 'user_id') ? 'user_id' : 'coach_id'
              if (this.operation === 'delete') rows.push(...(await db.query('delete from public.' + this.name + ' where ' + identifier(primary) + '=$1 returning *', [row[primary]])).rows)
              else {
                const columns = Object.keys(this.values)
                rows.push(...(await db.query('update public.' + this.name + ' set ' + columns.map((k, n) => identifier(k) + '=$' + (n + 2)).join(',') + ' where ' + identifier(primary) + '=$1 returning *', [row[primary], ...columns.map(k => sqlValue(this.values[k]))])).rows)
              }
            }
          }
        }
        const cleaned = normalize(rows).map(row => {
          if (typeof row.birth_date === 'string') row.birth_date = row.birth_date.slice(0, 10)
          return this.fields === '*' ? row : Object.fromEntries(this.fields.split(',').map(k => [k, row[k]]))
        })
        return { data: this.scalar ? cleaned[0] || null : cleaned, error: null }
      } catch (error) { return { data: null, error } }
    }
  }
  return {
    from: name => new Query(name),
    async rpc(name, args) {
      try {
        const keys = Object.keys(args)
        const query = 'select public.' + identifier(name) + '(' + keys.map((k, n) => identifier(k) + '=>$' + (n + 1)).join(',') + ') as result'
        return { data: normalize((await db.query(query, keys.map(k => sqlValue(args[k])))).rows[0].result), error: null }
      } catch (error) { return { data: null, error } }
    }
  }
}
