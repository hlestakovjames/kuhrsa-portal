export const memberElectionsMock = {
  overview: {
    activeElections: 1,
    upcomingElections: 1,
    completedElections: 2,
    votingStatus: "Eligible",
  },

  elections: [
    {
      id: "election-001",
      title: "KUHRSA Executive Committee Election",
      status: "Active",
      openingDate: "08 September 2026",
      closingDate: "15 September 2026",
      description: "Election of members to the ten approved KUHRSA elective Executive Board offices. Chairperson and Vice Chairperson contest as one joint ticket.",
      positions: 10,
    },
    {
      id: "election-002",
      title: "KUHRSA Department Representatives Election",
      status: "Upcoming",
      openingDate: "05 October 2026",
      closingDate: "10 October 2026",
      description: "Election of departmental representatives for the upcoming association cycle, subject to the applicable approved rules.",
      positions: 6,
    },
    {
      id: "election-003",
      title: "Previous Executive Committee Election",
      status: "Completed",
      openingDate: "01 September 2025",
      closingDate: "07 September 2025",
      description: "Completed executive committee election.",
      positions: 5,
    },
  ],

  candidates: [
    {
      id: "candidate-001",
      name: "Jordan Taylor / Morgan Lee",
      position: "Chairperson + Vice Chairperson (Joint Ticket)",
      election: "KUHRSA Executive Committee Election",
      category: "Students",
    },
    {
      id: "candidate-002",
      name: "Taylor Morgan",
      position: "Secretary General",
      election: "KUHRSA Executive Committee Election",
      category: "Student",
    },
    {
      id: "candidate-003",
      name: "Casey Jordan",
      position: "Treasurer / Finance Director",
      election: "KUHRSA Executive Committee Election",
      category: "Student",
    },
    {
      id: "candidate-004",
      name: "Riley James",
      position: "Organizing Secretary",
      election: "KUHRSA Executive Committee Election",
      category: "Student",
    },
  ],

  positions: [
    { id: "position-001", title: "Chairperson + Vice Chairperson (Joint Ticket)", candidates: 2 },
    { id: "position-002", title: "Secretary General", candidates: 2 },
    { id: "position-003", title: "Treasurer / Finance Director", candidates: 0 },
    { id: "position-004", title: "Publicity Secretary / Public Relations Officer", candidates: 0 },
    { id: "position-005", title: "Legal Affairs Secretary", candidates: 0 },
    { id: "position-006", title: "Academic and Research Director", candidates: 0 },
    { id: "position-007", title: "Membership and Welfare Director", candidates: 0 },
    { id: "position-008", title: "Sports, Culture and Talent Director", candidates: 0 },
    { id: "position-009", title: "Organizing Secretary", candidates: 0 },
  ],

  eligibility: {
    status: "Eligible",
    election: "KUHRSA Executive Committee Election",
    reason: "Only eligible Student members may vote or contest elective Executive Board offices. Alumni and Lecturers are not eligible for these elective roles.",
  },

  voting: {
    election: "KUHRSA Executive Committee Election",
    status: "Not Yet Voted",
    instructions: [
      "Review the election information and IEC notices.",
      "Review approved candidate profiles and joint-ticket details.",
      "Cast one secret ballot for each permitted elective office or joint ticket.",
      "Review your selections before final submission.",
    ],
  },

  votingRecord: [
    {
      id: "vote-001",
      election: "Previous Executive Committee Election",
      date: "07 September 2025",
      status: "Recorded",
    },
    {
      id: "vote-002",
      election: "Previous Department Representatives Election",
      date: "12 October 2025",
      status: "Recorded",
    },
  ],

  results: [
    {
      id: "result-001",
      election: "Previous Executive Committee Election",
      status: "Published",
      publishedDate: "08 September 2025",
    },
  ],
};
