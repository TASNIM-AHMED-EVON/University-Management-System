/**
 * kuet.js — Complete structured data for the KUET dummy website.
 * This is the single source of truth for all pages and API endpoints.
 * Your RAG pipeline should hit /api/* endpoints to ingest this data.
 */

const KUET = {

  // ──────────────────────────────────────────────
  // ABOUT
  // ──────────────────────────────────────────────
  about: {
    history: `Khulna University of Engineering & Technology (KUET) was established in 1967 as 'Khulna Engineering College' under the University of Rajshahi. During the Liberation War of 1971, development activities were suspended. After independence, academic activities restarted on June 03, 1974. In 1986, it was upgraded to Bangladesh Institute of Technology (BIT), Khulna. In 2003, it attained full university status as KUET by an Act of Parliament.`,
    vision: `To be a center of excellence in engineering education and research, producing competent engineers and scientists who contribute to national development and global technological advancement.`,
    mission: `To provide quality education, foster innovation, and conduct impactful research in engineering, science, and technology for sustainable development.`,
    location: `KUET Road, Teligati, Fulbarigate, Khulna-9203, Bangladesh. Coordinates: 22°54′00″N 89°30′07″E. The campus covers 117 acres, approximately 15 km from Khulna city center.`,
    established: 1967,
    campusArea: '117 acres',
    totalStudents: 5800,
    totalFaculty: 350,
    totalDepartments: 20,
    totalInstitutes: 3,
    ugSeats: 1065,
    phone: '+880 41 769468-75',
    email: 'registrar@kuet.ac.bd',
    website: 'https://www.kuet.ac.bd',
    rankings: [
      { body: 'QS World University Rankings Asia', year: 2025, position: '601–650' },
      { body: 'UI GreenMetric', year: 2024, position: 'Top 100 in Asia' },
      { body: 'Times Higher Education (Emerging Economies)', year: 2024, position: '301–400' }
    ],
    achievements: [
      'ICPC World Final 2024 — Honorable Mention (CSE+IEM team)',
      'NASA Space Apps Challenge 2021 — Global Winner "Best Mission Concept" (Team Mohakash)',
      '3 faculty ranked in Stanford World Top 2% Scientists 2024',
      'Huawei ICT Academy established at KUET'
    ],
    motto: 'Bestow me with Knowledge (প্রভু! আমায় জ্ঞান দাও)'
  },

  // ──────────────────────────────────────────────
  // ADMINISTRATION
  // ──────────────────────────────────────────────
  administration: {
    vc: {
      name: 'Professor Dr. Mohammad Shahidul Islam',
      title: 'Vice Chancellor',
      email: 'vc@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 100',
      office: 'Vice Chancellor\'s Office, Administrative Building, KUET'
    },
    proVc: {
      name: 'Professor Dr. Md. Aminul Haque Khan',
      title: 'Pro-Vice Chancellor',
      email: 'provc@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 101'
    },
    registrar: {
      name: 'Md. Anisur Rahman',
      title: 'Registrar',
      email: 'registrar@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 120'
    },
    treasurer: {
      name: 'Professor Dr. Md. Zahangir Alam',
      title: 'Treasurer',
      email: 'treasurer@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 125'
    },
    controllerOfExaminations: {
      name: 'Professor Dr. Md. Moshiur Rahman',
      title: 'Controller of Examinations',
      email: 'coe@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 130'
    },
    librarian: {
      name: 'Md. Habibur Rahman',
      title: 'Librarian',
      email: 'librarian@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 140'
    },
    chiefEngineer: {
      name: 'Md. Rafiqul Islam',
      title: 'Chief Engineer',
      email: 'ce.office@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 150'
    },
    chiefMedicalOfficer: {
      name: 'Dr. Md. Shahjahan',
      title: 'Chief Medical Officer',
      email: 'medical@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 160'
    },
    dsw: {
      name: 'Professor Dr. Mohammad Sultan Mahmud',
      title: 'Director, Student Welfare',
      email: 'dsw@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 165',
      services: [
        'Hall seat allotment', 'Scholarship administration', 'Career guidance',
        'Bus schedule management', 'Foreign student support', 'Sports & recreation',
        'BNCC coordination', 'Student club support'
      ]
    },
    directorResearch: {
      name: 'Professor Dr. Md. Abdur Razzak',
      title: 'Director, Research & Extension',
      email: 'research@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 170'
    },
    directorPlanning: {
      name: 'Professor Dr. Md. Rafiqul Islam Khan',
      title: 'Director, Planning & Development',
      email: 'planning@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 175'
    },
    iqac: {
      name: 'Professor Dr. Md. Mahbubul Alam',
      title: 'Director, IQAC',
      email: 'iqac@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 180'
    },
    committees: [
      { name: 'Syndicate', role: 'Highest governing body; approves policies and budgets' },
      { name: 'Academic Council', role: 'Oversees academic programs, curriculum, and examinations' },
      { name: 'Finance Committee', role: 'Reviews and recommends budget and financial matters' },
      { name: 'Planning & Development Committee', role: 'Reviews infrastructure and development projects' },
      { name: 'Committee for Advanced Studies & Research (CASR)', role: 'Oversees postgraduate programs and research grants' },
      { name: 'Budget Management Committee', role: 'Controls budget allocation across departments' },
      { name: 'Library Committee', role: 'Oversees library acquisitions and policy' },
      { name: 'Disciplinary Committee', role: 'Handles student and faculty disciplinary matters' },
      { name: 'Sexual Harassment Complaint Committee', role: 'Receives and investigates SHCC complaints' }
    ]
  },

  // ──────────────────────────────────────────────
  // HALLS OF RESIDENCE
  // ──────────────────────────────────────────────
  halls: [
    {
      slug: 'fhh',
      name: 'Fazlul Haque Hall',
      type: 'Male',
      capacity: 600,
      provost: 'Professor Dr. Md. Rezaul Karim',
      email: 'fhh@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 200',
      facilities: ['Common room', 'Reading room', 'TV room', 'Generator backup', 'Submersible pump']
    },
    {
      slug: 'lsh',
      name: 'Lalan Shah Hall',
      type: 'Male',
      capacity: 550,
      provost: 'Professor Dr. Md. Jahangir Alam',
      email: 'lsh@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 210'
    },
    {
      slug: 'kjah',
      name: 'Khan Jahan Ali Hall',
      type: 'Male',
      capacity: 600,
      provost: 'Professor Dr. Md. Sirajul Islam',
      email: 'kjah@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 220'
    },
    {
      slug: 'marh',
      name: 'Dr. M.A. Rashid Hall',
      type: 'Male',
      capacity: 500,
      provost: 'Professor Dr. Md. Nazrul Islam',
      email: 'marh@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 230'
    },
    {
      slug: 'rh',
      name: 'Rokeya Hall',
      type: 'Female',
      capacity: 300,
      provost: 'Professor Dr. Shamima Akter',
      email: 'rh@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 240',
      facilities: ['Common room', 'Reading room', 'Generator backup', '24hr security']
    },
    {
      slug: 'aeh',
      name: 'Amar Ekushey Hall',
      type: 'Male',
      capacity: 650,
      provost: 'Dr. Md. Salah Uddin Yusuf',
      email: 'aeh@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 250',
      facilities: ['Common room', 'Reading room', 'TV room', 'Generator backup', 'Submersible pump']
    },
    {
      slug: 'bsmrh',
      name: 'Bangabandhu Sheikh Mujibur Rahman Hall',
      type: 'Male',
      capacity: 700,
      provost: 'Professor Dr. Md. Rafiqul Islam',
      email: 'bsmrh@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 260'
    }
  ],

  // ──────────────────────────────────────────────
  // DEPARTMENTS (20 total)
  // ──────────────────────────────────────────────
  departments: [
    // ── Faculty of Civil Engineering ──
    {
      slug: 'ce', name: 'Civil Engineering', shortName: 'CE',
      faculty: 'Faculty of Civil Engineering',
      ugSeats: 120, hasPG: true,
      established: 1974,
      head: 'Professor Dr. Md. Mizanur Rahman',
      email: 'head@ce.kuet.ac.bd', phone: '+8802477733202, Ext-200',
      address: 'Old Academic Building (Civil Engineering Building), KUET, Khulna-9203',
      labs: ['Geotechnical Engineering Lab', 'Environmental Engineering Lab', 'Water Resources Engineering Lab',
             'Computer, Computation & Modelling Lab', 'Transportation Engineering Lab',
             'Concrete Lab', 'Survey Lab'],
      researchAreas: ['Structural Engineering', 'Geotechnical Engineering', 'Environmental Engineering',
                      'Transportation Engineering', 'Water Resources Management'],
      ugProgram: 'B.Sc. in Civil Engineering (4-year, 8-term)',
      pgProgram: 'M.Sc. in Civil Engineering; Ph.D.'
    },
    {
      slug: 'urp', name: 'Urban and Regional Planning', shortName: 'URP',
      faculty: 'Faculty of Civil Engineering',
      ugSeats: 60, hasPG: true,
      established: 2002,
      head: 'Professor Dr. Md. Shakil Akther',
      email: 'head@urp.kuet.ac.bd', phone: '+880 41 769468 Ext. 205',
      labs: ['Planning Studio', 'GIS Lab', 'Remote Sensing Lab'],
      researchAreas: ['Urban Planning', 'Regional Development', 'Land Use Planning', 'Housing & Settlement'],
      ugProgram: 'B.URP (4-year, 8-term)',
      pgProgram: 'M.URP; Ph.D.'
    },
    {
      slug: 'becm', name: 'Building Engineering and Construction Management', shortName: 'BECM',
      faculty: 'Faculty of Civil Engineering',
      ugSeats: 60, hasPG: false,
      established: 2010,
      head: 'Professor Dr. Md. Nurul Amin',
      email: 'head@becm.kuet.ac.bd',
      labs: ['Construction Management Lab', 'Building Materials Lab', 'CAD Lab'],
      researchAreas: ['Project Management', 'Green Building', 'BIM', 'Construction Technology'],
      ugProgram: 'B.Sc. in BECM (4-year, 8-term)'
    },
    {
      slug: 'arch', name: 'Architecture', shortName: 'ARCH',
      faculty: 'Faculty of Civil Engineering',
      ugSeats: 30, hasPG: false,
      established: 2012,
      head: 'Professor Dr. Md. Khalilur Rahman',
      email: 'head@arch.kuet.ac.bd',
      labs: ['Design Studio', 'Model Workshop', 'Digital Fabrication Lab'],
      researchAreas: ['Sustainable Architecture', 'Urban Design', 'Heritage Conservation'],
      ugProgram: 'B.Arch (5-year, 10-term)'
    },

    // ── Faculty of Electrical & Electronic Engineering ──
    {
      slug: 'eee', name: 'Electrical and Electronic Engineering', shortName: 'EEE',
      faculty: 'Faculty of Electrical and Electronic Engineering',
      ugSeats: 120, hasPG: true,
      established: 1974,
      head: 'Professor Dr. Md. Abdur Rahim',
      email: 'head@eee.kuet.ac.bd',
      labs: ['Electrical Machine Lab', 'High Voltage Engineering Lab', 'Microprocessor & Interfacing Lab',
             'Digital Electronics Lab', 'Power System & Protection Lab', 'Control Engineering Lab',
             'Power Electronics Lab', 'Communication Lab'],
      researchAreas: ['Power Systems', 'Renewable Energy', 'Control Systems', 'Signal Processing',
                      'VLSI Design', 'Wireless Communication'],
      ugProgram: 'B.Sc. in EEE (4-year, 8-term)',
      pgProgram: 'M.Sc. in EEE; Ph.D.'
    },
    {
      slug: 'cse', name: 'Computer Science and Engineering', shortName: 'CSE',
      faculty: 'Faculty of Electrical and Electronic Engineering',
      ugSeats: 120, hasPG: true,
      established: 1998,
      head: 'Professor Dr. Md. Al Mamun',
      email: 'head@cse.kuet.ac.bd', phone: '+880 41 769468 Ext. 400',
      labs: ['Programming Lab', 'IoT Lab', 'Networking Lab', 'AI & Machine Learning Lab',
             'Embedded Systems Lab', 'VLSI & IoT Research Lab', 'Software Engineering Lab',
             'Database Lab', 'Microprocessor Lab'],
      researchAreas: ['Machine Learning & AI', 'Internet of Things', 'Cybersecurity',
                      'Computer Vision', 'Natural Language Processing', 'Network Security',
                      'Software Engineering'],
      ugProgram: 'B.Sc. in CSE (4-year, 8-term)',
      pgProgram: 'M.Sc. in CSE; Ph.D.'
    },
    {
      slug: 'ece', name: 'Electronics and Communication Engineering', shortName: 'ECE',
      faculty: 'Faculty of Electrical and Electronic Engineering',
      ugSeats: 60, hasPG: true,
      established: 2004,
      head: 'Professor Dr. Md. Shoriful Islam',
      email: 'head@ece.kuet.ac.bd',
      labs: ['Analog Electronics Lab', 'Digital Signal Processing Lab', 'Antenna & RF Lab',
             'Communication Systems Lab', 'Optical Fiber Lab'],
      researchAreas: ['Antenna Design', 'Wireless Communication', 'Signal Processing',
                      'Optical Communication', 'Embedded Systems'],
      ugProgram: 'B.Sc. in ECE (4-year, 8-term)',
      pgProgram: 'M.Sc. in ECE; Ph.D.'
    },
    {
      slug: 'bme', name: 'Biomedical Engineering', shortName: 'BME',
      faculty: 'Faculty of Electrical and Electronic Engineering',
      ugSeats: 30, hasPG: true,
      established: 2008,
      head: 'Professor Dr. Md. Kamrul Hasan',
      email: 'head@bme.kuet.ac.bd',
      labs: ['Bioinstrumentation Lab', 'Medical Imaging Lab', 'Biosignal Processing Lab'],
      researchAreas: ['Medical Image Processing', 'Wearable Sensors', 'Biomechanics',
                      'Neural Engineering', 'Drug Delivery Systems'],
      ugProgram: 'B.Sc. in BME (4-year, 8-term)',
      pgProgram: 'M.Sc. in BME; Ph.D.'
    },
    {
      slug: 'mse', name: 'Materials Science and Engineering', shortName: 'MSE',
      faculty: 'Faculty of Electrical and Electronic Engineering',
      ugSeats: 30, hasPG: false,
      established: 2012,
      head: 'Professor Dr. Md. Zakir Hossain',
      email: 'head@mse.kuet.ac.bd',
      labs: ['Characterization Lab', 'Thin Film Lab', 'Nanomaterials Lab'],
      researchAreas: ['Nanomaterials', 'Semiconductor Devices', 'Thin Films', 'Corrosion Engineering'],
      ugProgram: 'B.Sc. in MSE (4-year, 8-term)'
    },

    // ── Faculty of Mechanical Engineering ──
    {
      slug: 'me', name: 'Mechanical Engineering', shortName: 'ME',
      faculty: 'Faculty of Mechanical Engineering',
      ugSeats: 120, hasPG: true,
      established: 1974,
      head: 'Professor Dr. Md. Zahidul Islam Khan',
      email: 'head@me.kuet.ac.bd',
      labs: ['Fluid Mechanics Lab', 'Heat Transfer Lab', 'Machine Design Lab',
             'Manufacturing Processes Lab', 'Metrology Lab', 'Thermal Engineering Lab',
             '3D Printing & Rapid Prototyping Lab'],
      researchAreas: ['Computational Fluid Dynamics', 'Renewable Energy Systems',
                      'Manufacturing Technology', 'Robotics & Automation', 'Thermal Engineering'],
      ugProgram: 'B.Sc. in ME (4-year, 8-term)',
      pgProgram: 'M.Sc. in ME; Ph.D.'
    },
    {
      slug: 'iem', name: 'Industrial Engineering and Management', shortName: 'IEM',
      faculty: 'Faculty of Mechanical Engineering',
      ugSeats: 60, hasPG: true,
      established: 2002,
      head: 'Professor Dr. Md. Amzad Hossain',
      email: 'head@iem.kuet.ac.bd',
      labs: ['Operations Research Lab', 'Quality Engineering Lab', 'Simulation Lab', 'Ergonomics Lab'],
      researchAreas: ['Supply Chain Management', 'Quality Management', 'Production Planning',
                      'Human Factors Engineering'],
      ugProgram: 'B.Sc. in IPE (Industrial & Production Engineering) (4-year)',
      pgProgram: 'M.Sc. in IEM; Ph.D.'
    },
    {
      slug: 'ese', name: 'Energy Science and Engineering', shortName: 'ESE',
      faculty: 'Faculty of Mechanical Engineering',
      ugSeats: 60, hasPG: true,
      established: 2010,
      head: 'Professor Dr. Md. Hasan',
      email: 'head@ese.kuet.ac.bd',
      labs: ['Solar Energy Lab', 'Wind Energy Lab', 'Fuel Cell Lab', 'Energy Audit Lab'],
      researchAreas: ['Solar Energy', 'Wind Power', 'Biomass Energy', 'Energy Efficiency'],
      ugProgram: 'B.Sc. in ESE (4-year, 8-term)',
      pgProgram: 'M.Sc. in ESE; Ph.D.'
    },
    {
      slug: 'le', name: 'Leather Engineering', shortName: 'LE',
      faculty: 'Faculty of Mechanical Engineering',
      ugSeats: 60, hasPG: false,
      established: 2004,
      head: 'Professor Dr. Md. Saiful Islam',
      email: 'head@le.kuet.ac.bd',
      labs: ['Wet Processing Lab', 'Finishing Lab', 'Footwear Design Lab', 'Leather Testing Lab'],
      researchAreas: ['Leather Processing', 'Footwear Technology', 'Sustainable Leather'],
      ugProgram: 'B.Sc. in LE (4-year, 8-term)'
    },
    {
      slug: 'te', name: 'Textile Engineering', shortName: 'TE',
      faculty: 'Faculty of Mechanical Engineering',
      ugSeats: 60, hasPG: false,
      established: 2004,
      head: 'Professor Dr. Md. Nazmul Ahsan',
      email: 'head@te.kuet.ac.bd',
      labs: ['Spinning Lab', 'Weaving Lab', 'Wet Processing Lab', 'Quality Control Lab'],
      researchAreas: ['Textile Dyeing', 'Technical Textiles', 'Fiber Technology'],
      ugProgram: 'B.Sc. in TE (4-year, 8-term)'
    },
    {
      slug: 'che', name: 'Chemical Engineering', shortName: 'ChE',
      faculty: 'Faculty of Mechanical Engineering',
      ugSeats: 60, hasPG: false,
      established: 2006,
      head: 'Professor Dr. Md. Rafiqul Islam',
      email: 'head@che.kuet.ac.bd',
      labs: ['Process Engineering Lab', 'Reaction Engineering Lab', 'Mass Transfer Lab',
             'Heat Transfer Lab', 'Polymer Lab'],
      researchAreas: ['Process Design', 'Environmental Engineering', 'Polymer Technology'],
      ugProgram: 'B.Sc. in ChE (4-year, 8-term)'
    },
    {
      slug: 'mte', name: 'Mechatronics Engineering', shortName: 'MTE',
      faculty: 'Faculty of Mechanical Engineering',
      ugSeats: 60, hasPG: false,
      established: 2012,
      head: 'Professor Dr. Md. Ahsanul Haque',
      email: 'head@mte.kuet.ac.bd',
      labs: ['Robotics Lab', 'PLC & Automation Lab', 'CNC Lab', 'Sensor & Actuator Lab'],
      researchAreas: ['Robotics', 'Automation', 'Control Systems', 'Smart Manufacturing'],
      ugProgram: 'B.Sc. in MTE (4-year, 8-term)'
    },

    // ── Faculty of Science & Humanities ──
    {
      slug: 'math', name: 'Mathematics', shortName: 'MATH',
      faculty: 'Faculty of Science and Humanities',
      ugSeats: 0, hasPG: true,
      established: 1974,
      head: 'Professor Dr. Md. Abdus Salam',
      email: 'head@math.kuet.ac.bd',
      researchAreas: ['Applied Mathematics', 'Fluid Dynamics', 'Numerical Analysis', 'Graph Theory'],
      pgProgram: 'M.Sc. in Mathematics; Ph.D.'
    },
    {
      slug: 'chem', name: 'Chemistry', shortName: 'CHEM',
      faculty: 'Faculty of Science and Humanities',
      ugSeats: 0, hasPG: true,
      established: 1974,
      head: 'Professor Dr. Md. Abdur Rahim',
      email: 'head@chem.kuet.ac.bd',
      labs: ['Organic Chemistry Lab', 'Physical Chemistry Lab', 'Analytical Chemistry Lab'],
      researchAreas: ['Organic Synthesis', 'Electrochemistry', 'Nanomaterials', 'Environmental Chemistry'],
      pgProgram: 'M.Sc. in Chemistry; Ph.D.'
    },
    {
      slug: 'phy', name: 'Physics', shortName: 'PHY',
      faculty: 'Faculty of Science and Humanities',
      ugSeats: 0, hasPG: true,
      established: 1974,
      head: 'Professor Dr. Md. Suman',
      email: 'suman@phy.kuet.ac.bd',
      labs: ['Optics Lab', 'Solid State Physics Lab', 'Nuclear Physics Lab'],
      researchAreas: ['Solid State Physics', 'Condensed Matter', 'Photonics', 'Nuclear Physics'],
      pgProgram: 'M.Sc. in Physics; Ph.D.'
    },
    {
      slug: 'hum', name: 'Humanities', shortName: 'HUM',
      faculty: 'Faculty of Science and Humanities',
      ugSeats: 0, hasPG: false,
      established: 1974,
      head: 'Professor Dr. Md. Hafizur Rahman',
      email: 'head@hum.kuet.ac.bd',
      description: 'Provides foundational courses in English, Sociology, Economics, and Management to all engineering students.'
    }
  ],

  // ──────────────────────────────────────────────
  // INSTITUTES (3)
  // ──────────────────────────────────────────────
  institutes: [
    {
      slug: 'iict',
      name: 'Institute of Information and Communication Technology',
      shortName: 'IICT',
      established: '05 October 2010',
      director: 'Professor Dr. Md. Touhidul Islam',
      email: 'iict@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 780 | +880-24-77733223',
      website: 'https://iict.kuet.ac.bd',
      programs: ['Ph.D. in ICT', 'M.Sc. in ICT', 'Postgraduate Diploma (PGD) in ICT',
                 'Professional Diploma', 'Professional Training'],
      description: 'The first institute at KUET, established to promote postgraduate education and research in ICT.',
      facilities: ['High-performance computing cluster', 'Networking lab', 'Software development lab',
                   'E-learning studio', 'Research library']
    },
    {
      slug: 'idm',
      name: 'Institute of Disaster Management',
      shortName: 'IDM',
      established: '2012',
      director: 'Professor Dr. Md. Jahir Uddin Khan',
      email: 'idm@kuet.ac.bd',
      programs: ['M.Sc. in Disaster Management', 'Professional Training on WASH in Emergency'],
      description: 'Conducts research, education, and training in disaster risk reduction and emergency response.',
      recentActivities: ['International Training on WASH in Emergency Settings, Cox\'s Bazar (2026)']
    },
    {
      slug: 'iept',
      name: 'Institute of Environment and Power Technology',
      shortName: 'IEPT',
      established: '2013',
      director: 'Professor Dr. Md. Aminul Islam',
      email: 'iept@kuet.ac.bd',
      programs: ['M.Sc. in Environmental Science', 'M.Sc. in Power Technology', 'Ph.D.'],
      description: 'Focuses on environmental sustainability, clean energy, and power technology research.'
    }
  ],

  // ──────────────────────────────────────────────
  // ACADEMIC PROGRAMS & ADMISSION
  // ──────────────────────────────────────────────
  admission: {
    ug: {
      description: 'Undergraduate admission at KUET is highly competitive. Approximately 10,000 applicants are invited for admission tests each year for 1,065 seats across 16 departments.',
      eligibility: 'Minimum GPA 3.5 in both SSC and HSC (or equivalent) with Physics, Chemistry, and Mathematics.',
      process: ['Online application via admission.kuet.ac.bd', 'Written admission test (Physics, Chemistry, Math, English)',
                'Merit-based department allocation', 'Final enrollment with documents'],
      examDate: 'Usually held in March–April each year',
      seats: {
        CE: 120, ME: 120, CSE: 120, EEE: 120, URP: 60, ECE: 60,
        TE: 60, BME: 30, MSE: 60, IEM: 60, BECM: 60, ARCH: 30,
        ESE: 60, LE: 60, ChE: 60, MTE: 60
      }
    },
    pg: {
      description: 'Postgraduate admission is conducted per semester (January and July sessions). Available programs: M.Sc., M.Engg., M.URP, M.Arch, and Ph.D.',
      eligibility: 'B.Sc. Engineering or equivalent with minimum CGPA 2.25/4.00',
      process: ['Online application via admission.kuet.ac.bd/pgadm', 'Written test and interview',
                'Merit-based selection', 'Enrollment with supervisor assignment'],
      sessions: ['January', 'July']
    }
  },

  // ──────────────────────────────────────────────
  // ACADEMIC CALENDAR (Current Year)
  // ──────────────────────────────────────────────
  academicCalendar: {
    session: '2025–2026',
    ugCalendar: [
      { event: 'Orientation Programme (New Batch 2025-26)', date: '20 May 2026' },
      { event: 'Classes Begin (All Years)', date: '1 June 2026' },
      { event: 'Eid-ul-Adha Vacation', date: '5–12 June 2026' },
      { event: 'Summer Vacation (Extended)', date: '25 May – 31 May 2026' },
      { event: 'PG Admission Result (July 2026)', date: '22 June 2026' },
      { event: '4th Year 1st Term Exam (EEE)', date: 'Nov 2025 – Jan 2026' },
      { event: 'University Day 2026', date: '31 August 2026' },
      { event: 'PG Course Registration (Postgraduate)', date: '27 July 2026' }
    ]
  },

  // ──────────────────────────────────────────────
  // NOTICES
  // ──────────────────────────────────────────────
  notices: [
    {
      id: 'n001', date: '2026-08-31', type: 'event',
      title: 'University Day 2026 Rally',
      content: 'University Day 2026 rally will begin at 9:30 AM from the Auditorium. All faculty, staff, and students are requested to attend.',
      department: 'General'
    },
    {
      id: 'n002', date: '2026-07-27', type: 'notice',
      title: 'Notice for Course Registration in Postgraduate Programs',
      content: 'All postgraduate students are requested to complete course registration for the July 2026 session within the stipulated time. Contact departmental office for details.',
      department: 'General'
    },
    {
      id: 'n003', date: '2026-06-24', type: 'event',
      title: 'Orientation Programme – New Batch 2025-26',
      content: 'Orientation Programme for First Year B.Sc. Engineering, B.URP and B.Arch students of Academic Session 2025-26 will be held on the designated date. New students must attend.',
      department: 'General'
    },
    {
      id: 'n004', date: '2026-06-22', type: 'result',
      title: 'PG Admission Result of July 2026',
      content: 'Postgraduate Admission Result for July 2026 session for all Departments has been published. Candidates can check results at admission.kuet.ac.bd.',
      department: 'General'
    },
    {
      id: 'n005', date: '2026-05-25', type: 'notice',
      title: 'Extension of Summer Vacation 2026',
      content: 'The Summer Vacation for 2026 has been extended. New schedule will be notified separately.',
      department: 'General'
    },
    {
      id: 'n006', date: '2026-01-19', type: 'circular',
      title: 'Job Circular for Various Posts',
      content: 'Applications are invited from eligible candidates for various posts at KUET. Qualification details available on the careers page.',
      department: 'Administration'
    },
    {
      id: 'n007', date: '2025-11-27', type: 'schedule',
      title: 'B.Sc. Engineering 4th Year 1st Term Examination Routine (Revised) – 2024 (EEE)',
      content: 'Revised examination schedule for 4th Year 1st Term has been published for EEE department. Check departmental notice board.',
      department: 'EEE'
    },
    {
      id: 'n008', date: '2025-08-17', type: 'schedule',
      title: 'Program for B.Sc. Engineering 2nd Year 1st Term Examination 2024 (EEE)',
      content: 'Examination schedule for 2nd Year 1st Term 2024 has been published. Students should check their assigned halls.',
      department: 'EEE'
    },
    {
      id: 'n009', date: '2026-03-15', type: 'notice',
      title: 'Notice Regarding Award of Research Grants for KUET Research Projects (KRP)',
      content: 'Faculty members interested in applying for KUET Research Project grants are requested to submit proposals to the Directorate of Research & Extension by the deadline.',
      department: 'Research'
    },
    {
      id: 'n010', date: '2026-08-20', type: 'notice',
      title: 'Hall Seat Allotment Application (Deadline: 29/08/2026)',
      content: 'Application form for hall seat allotment is now available. Students must submit applications by 29 August 2026.',
      department: 'DSW'
    }
  ],

  // ──────────────────────────────────────────────
  // RESEARCH
  // ──────────────────────────────────────────────
  research: {
    journals: [
      {
        name: 'Journal of Engineering Science (JES)',
        issn: '2075-4914',
        frequency: 'Twice yearly (June and December)',
        publisher: 'Faculty of Civil Engineering, KUET',
        scope: 'Engineering and Technology',
        url: '/journal/jes'
      }
    ],
    recentPublications: [
      { title: 'Low-cost desktop FDM 3D printer for drawing optical fibre', authors: 'KUET researchers', year: 2026 },
      { title: 'Microplastic/nanoplastic toxicity in plants – Review', authors: 'KUET researchers', year: 2026 },
      { title: 'Quad beam smartphone spectrometer for multichannel water contaminant detection', authors: 'KUET researchers', year: 2025 },
      { title: 'Wearable biosensor for detecting biosignals (BME)', authors: 'BME Department', year: 2025 },
      { title: 'A 3D-printed smartphone colorimeter for water contaminant detection', authors: 'KUET researchers', year: 2025 }
    ],
    crts: {
      name: 'Consultancy, Research and Testing Service (CRTS)',
      established: 1999,
      director: 'Professor Dr. Md. Mashiur Rahman',
      email: 'crts@kuet.ac.bd',
      phone: '+880 41 769468-75 Ext. 300',
      services: ['Material testing', 'Structural analysis', 'Soil testing', 'Water quality testing',
                 'Environmental impact assessment', 'Industrial consultancy'],
      affiliatedDepartments: ['CE', 'ME', 'ChE', 'EEE', 'CSE', 'ESE']
    },
    fundedProjects: [
      { title: 'UGC-funded Smart Grid Optimization Research', pi: 'Prof. Dr. Md. Abdur Rahim (EEE)', year: 2025, amount: 'BDT 15,00,000' },
      { title: 'KRP: AI-based Flood Prediction System', pi: 'Prof. Dr. Md. Al Mamun (CSE)', year: 2026, amount: 'BDT 12,00,000' },
      { title: 'UGC: Nanomaterial-based Solar Cell Efficiency', pi: 'Prof. Dr. Md. Zakir Hossain (MSE)', year: 2025, amount: 'BDT 10,00,000' }
    ]
  },

  // ──────────────────────────────────────────────
  // LIBRARY
  // ──────────────────────────────────────────────
  library: {
    name: 'KUET Central Library',
    email: 'librarian@kuet.ac.bd',
    phone: '+8801711280824',
    ugBorrowLimit: 3,
    borrowPeriod: '1 month',
    collections: ['Books', 'Journals', 'Newsletters', 'Thesis works', 'CDs/DVDs'],
    specialSections: ['Newspaper Section (10 national/local dailies)', 'Career Development Corner (BCS, IELTS, GRE)', 'E-Library (KUET network only)'],
    eLibraryAccess: 'Only accessible from KUET campus network',
    borrowCategories: {
      undergraduates: '3 volumes at a time, 1 month',
      postgraduates: '5 volumes at a time, 2 months',
      faculty: '10 volumes at a time, 3 months'
    },
    onlineAccess: 'IEEE Xplore, Elsevier ScienceDirect, Springer, Taylor & Francis (via UGC subscription)'
  },

  // ──────────────────────────────────────────────
  // STUDENT WELFARE CENTRE
  // ──────────────────────────────────────────────
  studentWelfare: {
    facilities: [
      { name: 'Central Cafeteria', description: 'Open 7 AM – 10 PM. Subsidized meals for students.' },
      { name: 'Open Stage', description: 'Outdoor amphitheatre for cultural events and programs.' },
      { name: 'Indoor Game Room', description: 'Table tennis, chess, carrom. Open 4 PM – 9 PM.' },
      { name: 'Gymnasium & Swimming Pool', description: 'Fully equipped gym. Swimming pool open seasonally.' },
      { name: 'KUET Archive', description: 'Historical documents, photos, and records of the university.' },
      { name: 'KUET Brand Shop', description: 'Official KUET merchandise, stationery.' },
      { name: 'Conference Room', description: 'Available for student club events and academic seminars.' },
      { name: 'BNCC Unit', description: 'Bangladesh National Cadet Corps – open to all students.' }
    ],
    busSchedule: [
      { route: 'KUET – Khulna City (Royel Crossing)', departure: ['7:00 AM', '8:00 AM', '2:00 PM', '5:00 PM'] },
      { route: 'KUET – Khalishpur', departure: ['7:30 AM', '8:30 AM', '2:30 PM', '5:30 PM'] },
      { route: 'KUET – Daulatpur', departure: ['7:15 AM', '8:15 AM', '2:15 PM', '5:15 PM'] }
    ],
    scholarships: [
      { name: 'Government Merit Scholarship', eligibility: 'Top 5% CGPA per session', amount: 'BDT 2,000/month' },
      { name: 'UGC Scholarship', eligibility: 'Academic merit + financial need', amount: 'Variable' },
      { name: 'KUET Stipend', eligibility: 'Financial hardship', amount: 'BDT 1,500/month' }
    ]
  },

  // ──────────────────────────────────────────────
  // SAMPLE FACULTY PROFILES
  // ──────────────────────────────────────────────
  facultyProfiles: [
    {
      slug: 'mdmashud', dept: 'me',
      name: 'Professor Dr. Mohammad Mashud',
      designation: 'Professor',
      email: 'mdmashud@me.kuet.ac.bd',
      researchInterests: ['Renewable Energy', 'Fluid Mechanics', 'Heat Transfer'],
      publications: 45, hIndex: 12
    },
    {
      slug: 'galib.kuet', dept: 'eee',
      name: 'Md. Sakib Galib Sourav',
      designation: 'Assistant Professor (On Leave)',
      email: 'galib.kuet@eee.kuet.ac.bd',
      researchInterests: ['Power Systems', 'Smart Grid', 'Renewable Energy']
    },
    {
      slug: 'suman', dept: 'phy',
      name: 'Professor Dr. Suman',
      designation: 'Professor',
      email: 'suman@phy.kuet.ac.bd',
      researchInterests: ['Solid State Physics', 'Condensed Matter', 'Nanomaterials']
    },
    {
      slug: 'akid', dept: 'becm',
      name: 'Dr. Akid',
      designation: 'Associate Professor',
      email: 'akid@becm.kuet.ac.bd',
      researchInterests: ['Construction Management', 'Green Building']
    }
  ]
};

module.exports = KUET;
