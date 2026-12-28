/* Everything you will want to update lives here. Edit, save, push. */
window.DATA = {
  github: "dpubuiltz",
  email: "deepu200713@gmail.com",
  linkedin: "https://www.linkedin.com/in/dpubuiltz",
  instagram: "https://www.instagram.com/00_g.n.d.p_003/",

  // The day you started, like "2026-12-28". Fill it in and the LeetCode panel shows "Day 12 of 365".
  leetcodeStart: "",

  // One full-screen panel each. shape: "crates" | "year" | "land" | "door"
  projects: [
    { title: "AI Smart Inventory", status: "In progress", shape: "crates",
      text: "An inventory manager with AI inside the everyday workflow, so running low gets noticed before running out." },
    { title: "365 days of LeetCode", status: "Ongoing", shape: "year",
      text: "One problem every day for a year. Each bead on the coil is a day, and each turn is a month." },
    { title: "This website", status: "Live", shape: "land",
      text: "A small neural network learned my name and placed every particle in it. This is what learning looks like: rolling downhill to the lowest point. Made with AI-assisted development." },
    { title: "Your internship project", status: "Open", shape: "door",
      text: "I'm looking for a first internship where I can ship real features and learn how production teams work.", url: "#contact", link: "Talk to me" }
  ],

  // The planner. When one is under way, move it up into projects.
  // shape: "tree" | "chart" | "digit" | "pages" | "code" | "hand" | "globe" | "voice"
  planNote: "Eight projects on my list, easiest first. I'll take them one at a time.",
  plan: [
    { title: "Algorithm visualiser", shape: "tree", tools: "JavaScript", text: "Watch sorting, searching and graph algorithms run one step at a time." },
    { title: "Stock forecaster", shape: "chart", tools: "Python, MySQL, scikit-learn", text: "Predicts the day each item runs out. It plugs into AI Smart Inventory." },
    { title: "Neural net from scratch", shape: "digit", tools: "Python, NumPy", text: "Reads handwritten digits with no AI library, so I know what every line does." },
    { title: "Ask my notes", shape: "pages", tools: "Python, Claude API", text: "Ask a question about my lecture PDFs and get the answer with its page number." },
    { title: "Code review buddy", shape: "code", tools: "Claude Code, Git, CLI", text: "Reads a change before I commit it and points out the bug I missed." },
    { title: "Voice tutor", shape: "voice", tools: "Python, Claude API", text: "Explains a topic out loud, then quizzes me until it sticks." },
    { title: "Sign language reader", shape: "hand", tools: "Python, OpenCV", text: "Follows a hand through the webcam and turns its signs into letters." },
    { title: "Tiny search engine", shape: "globe", tools: "Rust", text: "Crawls, indexes and ranks pages, built from the ground up." }
  ],

  skills: ["Python", "Claude Code", "Prompt engineering", "Data structures", "Algorithms", "CLI", "JavaScript", "MySQL", "Git", "Rust", "Problem solving"],

  journey: [
    { year: "2025", title: "Started B.Tech in CSE (AI & ML)", text: "Gayatri Vidya Parishad College for Degree and PG Courses, Visakhapatnam." },
    { year: "2026", title: "Finished first year with an 8.42 CGPA", text: "Then started second year, opened the dpubuiltz GitHub and began the inventory system." },
    { year: "Next", title: "First internship", text: "With 365 days of LeetCode on the way there." },
    { year: "2029", title: "Graduate", text: "With real software behind the degree." }
  ]
};
