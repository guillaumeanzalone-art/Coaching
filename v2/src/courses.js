// Bibliothèque pédagogique GA Coaching : le catalogue reste la source unique
// des livres affichés et des liens ouverts depuis les étagères.
export const COURSES = Object.freeze([
  { id: 'trepied', title: 'Le trépied du pied au squat', spineTitle: 'SQUAT TRIPOD', group: 'Squat', description: 'Appuis du pied et répartition de la pression.', file: 'trepied-pied-squat.html', source: 'Cours · Le trépied du pied au squat.html' },
  { id: 'buste', title: 'Le buste qui plonge au squat', spineTitle: 'BUSTE AU SQUAT', group: 'Squat', description: 'Coordination entre genoux, hanches et buste.', file: 'buste-qui-plonge-squat.html', source: 'Cours · Le buste qui plonge au squat.html' },
  { id: 'foot-pressure', title: 'Flat vs Heels : foot pressure', spineTitle: 'FLAT VS HEELS', group: 'Squat', description: 'Chaussures, talon et stabilité du pied.', file: 'flat-vs-heels-foot-pressure.html', source: 'Flat vs Heels _ le cours foot pressure.html' },
  { id: 'coude', title: 'Le coude au squat', spineTitle: 'COUDE AU SQUAT', group: 'Squat', description: 'Placement de la barre, dos et coudes.', file: 'coude-squat.html', source: 'coude-squat.html' },
  { id: 'stack', title: 'Le stack et la rétroversion du bassin', spineTitle: 'LE STACK', group: 'Squat', description: 'Placement du bassin et organisation du tronc.', file: 'stack-retroversion-bassin-squat.html', source: 'le-stack-retroversion-du-bassin-au-squat.html' },
  { id: 'hook-grip', title: 'Hook grip : le cours', spineTitle: 'HOOK GRIP', group: 'Technique', description: 'Comprendre et travailler la prise hook grip.', file: 'hook-grip.html', source: 'hook-grip-le-cours.html' },
  { id: 'anneaux', title: 'Muscle-up aux anneaux', spineTitle: 'MUSCLE UP', group: 'Technique', description: 'Cours préparé pour Kaoutar.', file: 'muscle-up-anneaux.html', source: 'Cours pour Kaoutar · Muscle-up aux anneaux.html' },
  { id: 'hanche', title: 'Mobilité de hanche', spineTitle: 'HANCHES', group: 'Mobilité & réhab', description: 'Applications au squat, sumo et bench.', file: 'mobilite-hanche-squat-sumo-bench.html', source: 'Mobilité de hanche · Squat, sumo, bench.html' },
  { id: 'genou', title: 'Réhab genou : reprise progressive', spineTitle: 'GENOUX', group: 'Mobilité & réhab', description: 'Fiche de reprise et de progression.', file: 'rehab-genou.html', source: 'Réhab genou · Reprise progressive.html' },
  { id: 'sacro', title: 'Réhab sacro-iliaque : Pokédex', spineTitle: 'SACRO-ILIAQUE', group: 'Mobilité & réhab', description: 'Bibliothèque d’exercices pour la région sacro-iliaque.', file: 'rehab-sacro-iliaque.html', source: 'rehab-sacro-iliaque-pokedex.html' },
  { id: 'stabilite', title: 'La Stabilité — yoga avec Sabine', spineTitle: 'STABILITÉ', group: 'Yoga & respiration', description: 'Cours de yoga consacré à la stabilité.', file: 'yoga-stabilite-sabine.html', source: 'La Stabilité · Cours de yoga · Sabine.html' },
  { id: 'respirer', title: 'Respirer le mouvement', spineTitle: 'RESPIRATION', group: 'Yoga & respiration', description: 'Cours de Sabine Anzalone sur la respiration et le mouvement.', file: 'respirer-le-mouvement.html', source: 'Respirer le mouvement _ Sabine Anzalone.html' },
  { id: 'roue', title: 'Vers la posture de la Roue', spineTitle: 'AMÉLIORER LA POSTURE', group: 'Yoga & respiration', description: 'Cours de Sabine Anzalone.', file: 'posture-de-la-roue.html', source: 'Vers la posture de la Roue _ Sabine Anzalone.html' },
])

export const COURSE_GROUPS = Object.freeze(['Tous', 'Squat', 'Technique', 'Mobilité & réhab', 'Yoga & respiration'])

export const COURSE_SHELF_COLORS = Object.freeze({
  Squat: '#a94b4a',
  Technique: '#467fa7',
  'Mobilité & réhab': '#628b58',
  'Yoga & respiration': '#8060a5',
})

const SHELF_DECOR = Object.freeze({
  Squat: ['candle'],
  Technique: ['globe'],
  'Mobilité & réhab': ['hourglass'],
  'Yoga & respiration': ['plant'],
})

const BASE_URL = (import.meta.env?.BASE_URL || '/').replace(/\/?$/, '/')
const assetUrl = name => `${BASE_URL}courses-library/${name}.png`

export function courseUrl(course) {
  return BASE_URL + 'cours/' + course.file
}

export function filterCourses(query = '', group = 'Tous') {
  const clean = value => String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
  const term = clean(query)
  return COURSES.filter(course => {
    if (group !== 'Tous' && course.group !== group) return false
    return !term || clean([course.title, course.spineTitle, course.group, course.description].join(' ')).includes(term)
  })
}

function node(tag, className = '', content = '') {
  const element = document.createElement(tag)
  if (className) element.className = className
  if (content) element.textContent = content
  return element
}

function slug(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function header(label) {
  const top = node('header', 'topbar courses-topbar')
  const back = node('button', 'back-button', label)
  back.type = 'button'
  back.dataset.coursesBack = 'true'
  top.append(back)
  const heading = node('div')
  heading.append(node('span', 'version', 'LA BRIGADE DE L’ARAIGNÉE'))
  heading.append(node('h1', '', 'Cours'))
  top.append(heading)
  return top
}

function courseBook(course, index) {
  const book = node('a', `courses-book courses-book--${slug(course.group)}`)
  const width = [48, 56, 64, 56, 64][index % 5]
  const height = 128
  book.href = courseUrl(course)
  book.target = '_blank'
  book.rel = 'noopener noreferrer'
  book.setAttribute('aria-label', course.title)
  book.title = `${course.title} — ${course.description}`
  book.dataset.courseId = course.id
  book.dataset.courseGroupValue = course.group
  book.style.setProperty('--book-height', `${height}px`)
  book.style.setProperty('--book-width', `${width}px`)
  book.style.setProperty('--book-lift', `${(index % 3) * 2}px`)
  const spine = node('span', 'courses-book__spine')
  spine.setAttribute('aria-hidden', 'true')
  spine.style.setProperty('--book-image', `url("${assetUrl('book-spine')}")`)
  const title = node('span', 'courses-book__title', course.spineTitle || course.title)
  title.setAttribute('aria-hidden', 'true')
  title.style.setProperty('--book-title-offset', `${index % 3}px`)
  spine.append(title)
  book.append(spine)
  return book
}

function shelf(category, courses, categoryIndex) {
  const section = node('section', `courses-shelf courses-shelf--${slug(category)}`)
  section.id = `courses-shelf-${slug(category)}`
  section.dataset.shelfGroup = category
  section.style.setProperty('--shelf-accent', COURSE_SHELF_COLORS[category] || '#9b7651')
  const header = node('div', 'courses-shelf__header')
  header.append(node('h3', 'courses-shelf__plaque', category))
  header.append(node('span', 'courses-shelf__count', `${courses.length} livres`))
  section.append(header)

  const track = node('div', 'courses-shelf__track')
  courses.forEach((course, index) => {
    const decorPosition = courses.length >= 4 ? index === 2 || (courses.length >= 5 && index === courses.length - 1) : index === courses.length - 1
    if (decorPosition) {
      const propNames = SHELF_DECOR[category] || []
      const prop = propNames[(index + categoryIndex) % propNames.length]
      if (prop) {
        const decor = node('img', `courses-shelf__decor courses-shelf__decor--${prop}`)
        decor.src = assetUrl(prop)
        decor.alt = ''
        decor.setAttribute('aria-hidden', 'true')
        decor.draggable = false
        track.append(decor)
      }
    }
    const book = courseBook(course, index + categoryIndex)
    track.append(book)
  })

  const shelfBoard = node('div', 'courses-shelf__board')
  shelfBoard.setAttribute('aria-hidden', 'true')
  track.append(shelfBoard)
  section.append(track)
  return section
}

export function mountCourses(root, onBack) {
  let query = ''
  let group = 'Tous'
  root.replaceChildren()
  const main = node('main', 'app-shell courses-page courses-library-page')
  main.append(header('← Accueil'))

  const intro = node('section', 'courses-library-intro')
  intro.append(node('span', 'courses-eyebrow', 'GA COACHING · ACADÉMIE'))
  intro.append(node('h2', '', 'La bibliothèque des cours'))
  intro.append(node('p', '', 'Choisis un livre pour ouvrir sa fiche pédagogique dans un nouvel onglet.'))
  main.append(intro)

  const tools = node('section', 'courses-tools')
  const searchLabel = node('label', 'courses-search-label')
  searchLabel.append(node('span', 'courses-search-heading', 'Le bureau du bibliothécaire'))
  searchLabel.append(node('span', 'courses-search-prompt', 'Retrouve un livre par son titre, sa catégorie ou son mouvement.'))
  const search = node('input', 'courses-search')
  search.type = 'search'
  search.placeholder = 'Ex. hook grip, squat tripod…'
  search.autocomplete = 'off'
  search.dataset.courseSearch = 'true'
  search.setAttribute('aria-label', 'Rechercher un livre par titre, catégorie ou mouvement')
  const searchFrame = node('div', 'courses-search-frame')
  const searchIcon = node('span', 'courses-search-icon')
  searchIcon.setAttribute('aria-hidden', 'true')
  searchFrame.append(searchIcon, search)
  searchLabel.append(searchFrame)
  tools.append(searchLabel)

  const filters = node('div', 'courses-filters')
  filters.setAttribute('aria-label', 'Filtrer les cours')
  COURSE_GROUPS.forEach(category => {
    const button = node('button', 'courses-filter', category)
    button.type = 'button'
    button.dataset.courseGroup = category
    button.setAttribute('aria-pressed', String(category === group))
    filters.append(button)
  })
  tools.append(filters)
  main.append(tools)

  const meta = node('div', 'courses-results-meta')
  meta.append(node('h3', '', 'Les rayons'))
  const resultCount = node('span', '', `${COURSES.length} cours`)
  meta.append(resultCount)
  main.append(meta)

  const library = node('div', 'courses-library')
  COURSE_GROUPS.filter(category => category !== 'Tous').forEach((category, index) => {
    library.append(shelf(category, COURSES.filter(course => course.group === category), index))
  })
  main.append(library)
  const empty = node('p', 'courses-empty', 'Aucun cours ne correspond à la recherche.')
  empty.hidden = true
  main.append(empty)
  root.append(main)

  function updateResults() {
    const matches = new Set(filterCourses(query, group).map(course => course.id))
    resultCount.textContent = `${matches.size} / ${COURSES.length} cours`
    empty.hidden = matches.size !== 0
    library.classList.toggle('has-no-matches', matches.size === 0)
    library.querySelectorAll('[data-course-id]').forEach(book => {
      const matched = matches.has(book.dataset.courseId)
      book.classList.toggle('is-dimmed', !matched)
    })
    filters.querySelectorAll('[data-course-group]').forEach(button => {
      const active = button.dataset.courseGroup === group
      button.setAttribute('aria-pressed', String(active))
      button.classList.toggle('is-active', active)
    })
  }

  root.onclick = event => {
    const back = event.target.closest('[data-courses-back]')
    if (back) {
      root.onclick = null
      root.oninput = null
      onBack()
      return
    }
    const filter = event.target.closest('[data-course-group]')
    if (filter) {
      group = filter.dataset.courseGroup
      updateResults()
      if (group !== 'Tous') {
        document.getElementById(`courses-shelf-${slug(group)}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })
      }
      return
    }
    const book = event.target.closest('[data-course-id]')
    if (book && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const newTab = window.open('about:blank', '_blank')
      if (newTab) {
        event.preventDefault()
        newTab.opener = null
        newTab.document.title = 'Ouverture du cours…'
        newTab.document.body.textContent = 'Ouverture du cours…'
        window.setTimeout(() => newTab.location.replace(book.href), 420)
      }
      book.classList.remove('is-opening')
      void book.offsetWidth
      book.classList.add('is-opening')
      window.setTimeout(() => book.classList.remove('is-opening'), 450)
    }
  }

  root.oninput = event => {
    if (event.target.matches('[data-course-search]')) {
      query = event.target.value
      updateResults()
    }
  }
  updateResults()
}
