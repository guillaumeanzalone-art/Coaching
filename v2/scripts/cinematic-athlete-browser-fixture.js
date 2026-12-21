// Isolated visual QA, never imported by the production application.
import '../src/style.css'
import '../src/athlete-sprites.css'
import '../src/athlete-sprites-motion.css'
import '../src/theme-spider.css'
import '../src/theme-athlete-cinematic.css'
import '../src/training-ux.css'
import { getAthlete } from '../src/athletes.js'
import { mountTraining } from '../src/training.js'
import { getAthleteTheme } from '../src/athlete-themes.js'
import { renderCinematicAthleteProfile } from '../src/athlete-cinematic-banner.js'

const params = new URLSearchParams(location.search)
const person = getAthlete(params.get('athlete') || 'carl')
document.body.dataset.appBackdrop = 'custom-athlete'
const program = {
  id: 'cinematic-qa-' + person.id,
  athlete: { id: person.id, name: person.name },
  weeks: [{
    id: 'qa-week', number: 1, label: 'Semaine 1',
    days: [{
      id: 'qa-day', name: 'Séance de test', emoji: '',
      exercises: [{
        id: 'qa-squat', name: 'Squat', type: 'SQ', variant: '', usesRpe: true,
        sets: [{ id: 'qa-set', reps: 5, percent: 70, loadRange: '', intensity: 'RPE 7', source: 'Test', load: '', rpe: '', status: 'pending' }]
      }]
    }]
  }]
}
if (params.has('empty')) {
  document.querySelector('#app').innerHTML = renderCinematicAthleteProfile(getAthleteTheme(person.id), person)
} else mountTraining(document.querySelector('#app'), () => {}, program, {
  cloudAthleteSlug: person.id, bodyWeight: null,
  canEdit: true, isOwnAthlete: params.get('role') === 'athlete'
})
