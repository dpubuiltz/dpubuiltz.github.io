/* Everything you will want to update lives here. Edit, save, push. */
window.DATA = {
  github: "dpubuiltz",
  email: "deepu200713@gmail.com",
  linkedin: "https://www.linkedin.com/in/dpubuiltz",
  instagram: "https://www.instagram.com/00_g.n.d.p_003/",

  // The day you started, like "2026-12-28". Fill it in and the LeetCode panel shows "Day 12 of 365".
  leetcodeStart: "",

  // One full-screen panel each. shape: "dust" | "tree" | "year" | "land" | "cards". clip: a looping picture of the real thing
  projects: [
    { title: "LeetCode coach", status: "Built", shape: "dust", clip: "coach/clip",
      text: "Syncs the problems I solve, then brings each one back just before I forget it, with hints, a timer and a plan for my weak topics. Python and MySQL.", url: "https://github.com/dpubuiltz/leetcode-coach", link: "See the code" },
    { title: "Algorithm visualiser", status: "Live", shape: "dust", clip: "visualiser/clip",
      text: "Watch sorting, searching and graph algorithms run one step at a time, next to the Python behind them. Try it with your own numbers.", url: "visualiser/", link: "Open it" },
    { title: "365 days of LeetCode", status: "Ongoing", shape: "year",
      text: "One problem every day for a year. Each bead on the coil is a day, and each turn is a month." },
    { title: "This website", status: "Live", shape: "land",
      text: "Everything moving behind these words is drawn point by point, with my own WebGL code and no 3D library. Made with AI-assisted development.", url: "https://github.com/dpubuiltz/dpubuiltz.github.io", link: "See the code" }
  ],

  // The planner. When one is under way, move it up into projects.
  // shape: "chart" | "digit" | "pages" | "code" | "hand" | "globe" | "voice"
  planNote: "Seven projects on my list, easiest first. I'll take them one at a time.",
  plan: [
    { title: "Stock forecaster", shape: "chart", tools: "Python, MySQL, scikit-learn", text: "Reads a shop's past sales and predicts the day each item runs out." },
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
    { year: "2026", title: "Finished first year with an 8.42 CGPA", text: "Then started second year, opened the dpubuiltz GitHub and built the algorithm visualiser and LeetCode coach." },
    { year: "Next", title: "365 days of LeetCode", text: "And the projects on my list, one at a time." },
    { year: "2029", title: "Graduate", text: "With real software behind the degree." }
  ]
};
