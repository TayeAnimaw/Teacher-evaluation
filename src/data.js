import { ADMAS } from './admasData'
// Static reference data and question banks (modelled on the two Google Forms).

export const DEPARTMENTS = ['ICT', 'Business and Finance']

export const FIELDS = {
  ICT: ['Hardware and Network'],
  'Business and Finance': ['Accounting', 'Marketing', 'Secretarial Science'],
}

export const TRAINERS = [
  { id: 't1', name: 'Eskadmas Melaku', dept: 'ICT', employment: 'Fulltime', sex: 'Male' },
  { id: 't2', name: 'Taye A', dept: 'ICT', employment: 'Part-time', sex: 'Male' },
  { id: 't3', name: 'Teshale', dept: 'Business and Finance', employment: 'Fulltime', sex: 'Male' },
  { id: 't4', name: 'Shegaw', dept: 'Business and Finance', employment: 'Fulltime', sex: 'Male' },
  { id: 't5', name: 'Gashaw', dept: 'Business and Finance', employment: 'Part-time', sex: 'Male' },
  { id: 't6', name: 'Yosef', dept: 'ICT', employment: 'Fulltime', sex: 'Male' },
  { id: 't7', name: 'Demelash', dept: 'ICT', employment: 'Fulltime', sex: 'Male' },
  { id: 't8', name: 'Sisay', dept: 'Business and Finance', employment: 'Fulltime', sex: 'Male' },
  { id: 't9', name: 'Tesfaye', dept: 'ICT', employment: 'Part-time', sex: 'Male' },
  { id: 't10', name: 'Mulugeta', dept: 'Business and Finance', employment: 'Fulltime', sex: 'Male' },
  { id: 't11', name: 'Getachew', dept: 'ICT', employment: 'Fulltime', sex: 'Male' },
  { id: 't12', name: 'Bekele', dept: 'Business and Finance', employment: 'Part-time', sex: 'Male' },
]

export const UNITS = [
  { id: 'u1', title: 'Install and configure computer systems', dept: 'ICT' },
  { id: 'u2', title: 'Maintain computer equipment and systems', dept: 'ICT' },
  { id: 'u3', title: 'Administer network', dept: 'ICT' },
  { id: 'u4', title: 'Perform basic bookkeeping', dept: 'Business and Finance' },
  { id: 'u5', title: 'Prepare financial reports', dept: 'Business and Finance' },
  { id: 'u6', title: 'Apply marketing principles', dept: 'Business and Finance' },
  { id: 'u7', title: 'Process office correspondence', dept: 'Business and Finance' },
]

export const SECTIONS = ['13-1RHA5', '14-1EHA1', '15-1RHM4', '15-2EHN2', '16-1RHA3']
export const LEVELS = [1, 2, 3, 4]
export const YEARS = ['2019 - 2020', '2020 - 2021', '2021 - 2022', '2022 - 2023', '2023 - 2024', '2024 - 2025', '2025 - 2026', '2026 - 2027']
export const SEMESTERS = ['I', 'II', 'III']

export const RATING_LABELS = ['Very poor', 'Poor', 'Satisfactory', 'Good', 'Excellent']

// Trainer self-assessment, grouped by area (1-5 scale)
export const SELF_QUESTIONS = [
  {
    group: 'Planning and preparation',
    items: [
      ['s1', 'I prepare a session plan for every unit of competency before delivery.'],
      ['s2', 'I prepare learning materials, handouts and tools in advance.'],
      ['s3', 'I align my training with the occupational standard and the TVET curriculum.'],
    ],
  },
  {
    group: 'Training delivery',
    items: [
      ['s4', 'I explain learning outcomes clearly at the start of each session.'],
      ['s5', 'I balance theory with practical, hands-on workshop activities.'],
      ['s6', 'I use varied methods (demonstration, group work, projects) to engage trainees.'],
      ['s7', 'I start and finish sessions on time and use the full contact hours.'],
    ],
  },
  {
    group: 'Assessment',
    items: [
      ['s8', 'I assess trainees using clear criteria, in line with competency-based assessment.'],
      ['s9', 'I give timely, constructive feedback on trainees’ work.'],
      ['s10', 'I keep accurate attendance and assessment records.'],
    ],
  },
  {
    group: 'Professional conduct and development',
    items: [
      ['s11', 'I treat all trainees fairly and respectfully.'],
      ['s12', 'I keep my industry skills and knowledge up to date.'],
      ['s13', 'I support trainees outside class (guidance, counselling, extra help).'],
    ],
  },
]

// Student/trainee evaluation of a trainer (1-5 scale)
export const STUDENT_QUESTIONS = [
  { id: 'q1', text: 'The instructor comes to class prepared and organised.' },
  { id: 'q2', text: 'The instructor explains the learning outcomes of each unit clearly.' },
  { id: 'q3', text: 'The instructor explains concepts in a way that is easy to understand.' },
  { id: 'q4', text: 'The instructor gives enough practical, hands-on workshop time.' },
  { id: 'q5', text: 'The instructor starts and ends classes on time.' },
  { id: 'q6', text: 'The instructor is regular and attends all scheduled sessions.' },
  { id: 'q7', text: 'The instructor uses assessments that match what was taught.' },
  { id: 'q8', text: 'The instructor returns results and feedback on time.' },
  { id: 'q9', text: 'The instructor treats all trainees respectfully and fairly.' },
  { id: 'q10', text: 'The instructor is available and willing to help trainees outside class.' },
  { id: 'q11', text: 'Overall, I am satisfied with this instructor.' },
]

// Department head's evaluation of a trainer (1-5 scale)
export const DEPT_QUESTIONS = [
  { id: 'd1', text: 'Submits session plans and teaching materials on time.' },
  { id: 'd2', text: 'Delivers training in line with the occupational standard and curriculum.' },
  { id: 'd3', text: 'Attends classes regularly and punctually.' },
  { id: 'd4', text: 'Completes assessments and submits results within the deadline.' },
  { id: 'd5', text: 'Keeps accurate trainee attendance and assessment records.' },
  { id: 'd6', text: 'Maintains workshop, tools and equipment responsibly.' },
  { id: 'd7', text: 'Cooperates with colleagues and takes part in department activities.' },
  { id: 'd8', text: 'Follows institutional rules and professional ethics.' },
  { id: 'd9', text: 'Shows commitment to professional development and improvement.' },
  { id: 'd10', text: 'Overall performance of the instructor as seen by the department.' },
]

// How the three sources combine into the overall total (must add up to 100).
export const WEIGHTS = { student: 50, dept: 30, self: 20 }

// Student responses count towards scores once approved (older records have no status and count).
export const isCounted = (e) => !e.status || e.status === 'approved'

export const gradeLabel = (v) =>
  !v ? 'Not rated' : v >= 4.5 ? 'Excellent' : v >= 4 ? 'Very good' : v >= 3.5 ? 'Good' : v >= 3 ? 'Satisfactory' : 'Needs improvement'

export const DEMO_USERS = [
  { id: 'u-admin', role: 'admin', name: 'System Admin', email: 'admin@demo.edu', password: 'demo' },
  { id: 'u-head-ict', role: 'head', name: 'ICT Department Head', email: 'head.ict@demo.edu', password: 'demo', dept: 'ICT' },
  { id: 'u-head-bf', role: 'head', name: 'Business Dept Head', email: 'head.bf@demo.edu', password: 'demo', dept: 'Business and Finance' },
]

export const ROLE_LABEL = {
  admin: 'Administrator',
  head: 'Department Head',
  trainer: 'Instructor',
  student: 'Student',
}

export const avg = (obj) => {
  const v = Object.values(obj || {}).map(Number).filter(Boolean)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0
}

/* ---------- programs and per-program assessment criteria ---------- */

export const SEED_PROGRAMS = [
  { id: 'p-tvet', name: 'TVET', unitLabel: 'Unit of competency', levelLabel: 'Level', levels: [1, 2, 3, 4] },
  { id: 'p-degree', name: 'Degree', unitLabel: 'Course', levelLabel: 'Year of study', levels: [1, 2, 3, 4, 5] },
  { id: 'p-masters', name: 'Masters', unitLabel: 'Course', levelLabel: 'Year of study', levels: [1, 2, 3] },
]

export const SEED_UNITS = [
  ...UNITS.map((u) => ({ ...u, program: 'p-tvet' })),
  { id: 'u8', title: 'Database Systems', dept: 'ICT', program: 'p-degree' },
  { id: 'u9', title: 'Software Engineering', dept: 'ICT', program: 'p-degree' },
  { id: 'u10', title: 'Financial Accounting I', dept: 'Business and Finance', program: 'p-degree' },
  { id: 'u11', title: 'Principles of Marketing', dept: 'Business and Finance', program: 'p-degree' },
  { id: 'u12', title: 'Advanced Research Methods', dept: 'ICT', program: 'p-masters' },
  { id: 'u13', title: 'Strategic Management', dept: 'Business and Finance', program: 'p-masters' },
  { id: 'u14', title: 'Advanced Database Systems', dept: 'ICT', program: 'p-masters' },
]

const DEGREE = {
  student: [
    'The lecturer explains the course outline and learning outcomes at the start.',
    'Lectures are well organised and delivered clearly.',
    'The lecturer links theory to real-world applications.',
    'The lecturer encourages participation, questions and critical thinking.',
    'Lecture hours are used fully and classes start on time.',
    'Assignments, quizzes and exams reflect what was taught.',
    'Marks and feedback are returned on time.',
    'The lecturer recommends useful reading materials and references.',
    'The lecturer is approachable and available during consultation hours.',
    'Overall, I am satisfied with this lecturer.',
  ],
  self: [
    ['Course planning', 'I prepare a syllabus aligned with the approved course outline and credit hours.'],
    ['Course planning', 'I prepare lecture notes, slides and references before the semester starts.'],
    ['Teaching', 'I use varied methods (lecture, discussion, case study, group work).'],
    ['Teaching', 'I link course content to practice and current developments in the field.'],
    ['Assessment', 'My assessments are fair, valid and aligned with learning outcomes.'],
    ['Assessment', 'I return marks and feedback within the university deadlines.'],
    ['Professional development', 'I keep up to date through reading, research and training.'],
    ['Professional development', 'I advise and mentor students outside class.'],
  ],
  dept: [
    'Submits the course syllabus and teaching materials on time.',
    'Teaches according to the course outline and credit hours.',
    'Attends classes regularly and punctually.',
    'Prepares exams and submits grades within the deadline.',
    'Handles student concerns professionally.',
    'Contributes to research, publication or community service.',
    'Cooperates with colleagues and department activities.',
    'Follows academic rules and professional ethics.',
    'Overall performance of the lecturer as seen by the department.',
  ],
}

const MASTERS = {
  student: [
    'The course content is advanced, current and relevant to my research area.',
    'The instructor explains the research methodology expected in this course.',
    'The instructor encourages independent and critical thinking.',
    'Seminars and discussions are well facilitated.',
    'The instructor gives timely and useful feedback on papers and proposals.',
    'The instructor provides access to current literature and resources.',
    'Assessment is fair and rewards depth of analysis.',
    'The instructor is available for academic consultation.',
    'The instructor promotes academic integrity and research ethics.',
    'Overall, I am satisfied with this instructor.',
  ],
  self: [
    ['Course design', 'My course design reflects the graduate program outcomes and current literature.'],
    ['Course design', 'I provide a reading list and resources that match the course depth.'],
    ['Delivery', 'I use seminar-style and discussion-based teaching that builds critical analysis.'],
    ['Delivery', 'I guide students in research methods and academic writing.'],
    ['Supervision', 'I give timely feedback on proposals, drafts and thesis chapters.'],
    ['Supervision', 'I meet my supervisees regularly and track their milestones.'],
    ['Professional', 'I take part in research, publication and scholarly activity.'],
    ['Professional', 'I uphold research ethics and academic integrity.'],
  ],
  dept: [
    'Delivers graduate courses according to schedule and outline.',
    'Meets thesis supervision milestones and deadlines.',
    'Gives timely feedback to graduate students.',
    'Produces research output (publications, projects).',
    'Contributes to graduate program committees and activities.',
    'Submits grades and course documents on time.',
    'Follows research ethics and academic rules.',
    'Overall performance of the instructor as seen by the department.',
  ],
}

// Ready-made checklists the administrator can start from (or ignore and write from scratch).
export const TEMPLATES = [
  {
    id: 'tpl-admas-tvet', name: 'Admas TVET official forms (Amharic)',
    student: ADMAS.student22, self: ADMAS.supervisor, dept: ADMAS.supervisor,
  },
  {
    id: 'tpl-admas-degree', name: 'Admas Degree / Masters official forms (Amharic)',
    student: ADMAS.student19, self: ADMAS.student19, dept: ADMAS.student19,
  },
  {
    id: 'tpl-tvet', name: 'TVET standard checklist',
    student: STUDENT_QUESTIONS.map((q) => ['', q.text]),
    self: SELF_QUESTIONS.flatMap((g) => g.items.map(([, text]) => [g.group, text])),
    dept: DEPT_QUESTIONS.map((q) => ['', q.text]),
  },
  {
    id: 'tpl-degree', name: 'Degree standard checklist',
    student: DEGREE.student.map((t) => ['', t]), self: DEGREE.self, dept: DEGREE.dept.map((t) => ['', t]),
  },
  {
    id: 'tpl-masters', name: 'Masters standard checklist',
    student: MASTERS.student.map((t) => ['', t]), self: MASTERS.self, dept: MASTERS.dept.map((t) => ['', t]),
  },
]

export const CRITERIA_TYPES = [
  ['student', 'Student evaluation'],
  ['self', 'Instructor self-assessment'],
  ['dept', 'Department evaluation'],
]

// Criteria rows for one template, all three types, ready to attach to a program.
export function templateCriteria(templateOrId, programId) {
  const tpl = typeof templateOrId === 'string' ? TEMPLATES.find((t) => t.id === templateOrId) : templateOrId
  if (!tpl) return []
  return CRITERIA_TYPES.flatMap(([type]) =>
    tpl[type].map(([group, text], i) => ({ id: `c-${programId}-${type}-${i}-${Math.random().toString(36).slice(2, 6)}`, program: programId, type, group, text })))
}

export function buildSeedCriteria() {
  return [
    ...templateCriteria('tpl-tvet', 'p-tvet'),
    ...templateCriteria('tpl-degree', 'p-degree'),
    ...templateCriteria('tpl-masters', 'p-masters'),
  ]
}
