// Programme names and department labels checked against Chuka University's official course directory.
// Keep the official directory link visible so students can confirm new or renamed programmes.
import { CHUKA_OFFICIAL_PROGRAMME_NAMES } from './chukaOfficialProgrammes.js'

const PROFILE_PROGRAMMES = [
  { name: 'Bachelor of Air Travel and Aviation Management' },
  { name: 'Bachelor of Arts (General)' },
  { name: 'Bachelor of Arts in Communication Studies', department: 'Humanities' },
  { name: 'Bachelor of Arts in Criminology and Security Studies' },
  { name: 'Bachelor of Arts in Economics and Sociology' },
  { name: 'Bachelor of Arts in Geography and Economics' },
  { name: 'Bachelor of Arts in Government and International Relations', department: 'Humanities' },
  { name: 'Bachelor of Arts in History and Economics' },
  { name: 'Bachelor of Arts in Journalism and Mass Communication', department: 'Humanities' },
  { name: 'Bachelor of Arts in Kiswahili and Communication' },
  { name: 'Bachelor of Arts in Kiswahili and Geography' },
  { name: 'Bachelor of Arts in Linguistics and Literature' },
  { name: 'Bachelor of Arts in Mathematics and Economics' },
  { name: 'Bachelor of Arts in Philosophy', department: 'Humanities' },
  { name: 'Bachelor of Arts in Project Planning and Management', department: 'Humanities' },
  { name: 'Bachelor of Arts in Religious Studies', department: 'Humanities' },
  { name: 'Bachelor of Arts in Sociology', department: 'Humanities' },
  { name: 'Bachelor of Commerce' },
  { name: 'Bachelor of Education (Arts)' },
  { name: 'Bachelor of Education (Early Childhood Development)' },
  { name: 'Bachelor of Education (Primary Option)' },
  { name: 'Bachelor of Education (Science)' },
  { name: 'Bachelor of Laws', department: 'Law' },
  { name: 'Bachelor of Psychology' },
  { name: 'Bachelor of Procurement and Logistics Management' },
  { name: 'Bachelor of Science' },
  { name: 'Bachelor of Science in Actuarial Science', department: 'Physical Science' },
  { name: 'Bachelor of Science in Agribusiness Management' },
  { name: 'Bachelor of Science in Agricultural Economics' },
  { name: 'Bachelor of Science in Agricultural Education and Extension' },
  { name: 'Bachelor of Science in Agriculture' },
  { name: 'Bachelor of Science in Animal Health and Production' },
  { name: 'Bachelor of Science in Animal Products Technology' },
  { name: 'Bachelor of Science in Animal Science' },
  { name: 'Bachelor of Science in Applied Computer Science' },
  { name: 'Bachelor of Science in Applied Statistics', department: 'Physical Science' },
  { name: 'Bachelor of Science in Biochemistry', department: 'Biological Sciences' },
  { name: 'Bachelor of Science in Biology', department: 'Biological Sciences' },
  { name: 'Bachelor of Science in Biomedical Science and Technology', department: 'Biological Sciences' },
  { name: 'Bachelor of Science in Business Information Technology' },
  { name: 'Bachelor of Science in Chemistry', department: 'Physical Science' },
  { name: 'Bachelor of Science in Community Development' },
  { name: 'Bachelor of Science in Computer Science' },
  { name: 'Bachelor of Science in Electrical and Electronics Engineering', department: 'Electrical and Electronics Engineering' },
  { name: 'Bachelor of Science in Aeronautical Engineering', department: 'Electrical and Electronics Engineering' },
  { name: 'Bachelor of Science in Engineering Physics', department: 'Physical Science' },
  { name: 'Bachelor of Science in Environmental Chemistry' },
  { name: 'Bachelor of Science in Environmental Science' },
  { name: 'Bachelor of Science in Fisheries and Aquaculture', department: 'Biological Sciences' },
  { name: 'Bachelor of Science in Food Science and Technology' },
  { name: 'Bachelor of Science in Health Records and Information Management' },
  { name: 'Bachelor of Science in Horticulture' },
  { name: 'Bachelor of Science in Human Nutrition and Dietetics' },
  { name: 'Bachelor of Science in Industrial Chemistry', department: 'Physical Science' },
  { name: 'Bachelor of Science in Information Science' },
  { name: 'Bachelor of Science in Mathematics', department: 'Physical Science' },
  { name: 'Bachelor of Science in Microbiology and Biotechnology', department: 'Biological Sciences' },
  { name: 'Bachelor of Science in Natural Resources Management' },
  { name: 'Bachelor of Science in Nursing' },
  { name: 'Bachelor of Science in Physics', department: 'Physical Science' },
  { name: 'Bachelor of Science in Renewable Energy' },
  { name: 'Bachelor of Science in Sustainable Forestry Enterprise and Management' },
  { name: 'Bachelor of Tourism and Hotel Management' },
  { name: 'Bachelor of Tourism Management' },
  { name: 'Diploma in Architecture', department: 'Electrical and Electronics Engineering' },
  { name: 'Diploma in Building Engineering', department: 'Electrical and Electronics Engineering' },
  { name: 'Diploma in Electrical and Electronics Engineering', department: 'Electrical and Electronics Engineering' },
  { name: 'Diploma in Mechanical Engineering', department: 'Electrical and Electronics Engineering' },
  { name: 'Diploma in Civil Engineering', department: 'Electrical and Electronics Engineering' },
]

// Merge the curated undergraduate labels with the full official directory (certificates,
// diplomas, postgraduate and doctoral programmes included). Keep the curated department
// mapping when a programme appears in both sources.
const normalizedName = (name) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
const PROFILE_PROGRAMME_NAMES = new Map(PROFILE_PROGRAMMES.map((programme) => [normalizedName(programme.name), programme]))
for (const name of CHUKA_OFFICIAL_PROGRAMME_NAMES) {
  const key = normalizedName(name)
  if (!PROFILE_PROGRAMME_NAMES.has(key)) PROFILE_PROGRAMME_NAMES.set(key, { name: name.trim().replace(/\s+/g, ' ') })
}

export const CHUKA_PROGRAMMES = [...PROFILE_PROGRAMME_NAMES.values()]

export const CHUKA_DEPARTMENTS = [
  'Agricultural Economics, Agribusiness Management and Agricultural Education and Extension',
  'Animal Sciences',
  'Biological Sciences',
  'Business Administration',
  'Computer Science',
  'Education',
  'Electrical and Electronics Engineering',
  'Environmental Science and Resources Development',
  'Food Technology',
  'Humanities',
  'Law',
  'Management Sciences',
  'Nursing Sciences',
  'Physical Science',
  'Plant Sciences',
  'Social Sciences',
]

export const CHUKA_COURSE_DIRECTORY_URL = 'https://www.chuka.ac.ke/course-search/'
