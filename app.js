(function () {
  const data = window.PORTFOLIO_DATA;
  const state = {
    skills: new Set(),
    search: "",
    activeDemo: "plotweb",
    plotRelation: "alliance",
    aiScore: null
  };

  const timer = {
    duration: 35 * 60,
    remaining: 35 * 60,
    interval: null,
    running: false
  };
  let typewriterInterval = null;
  let typewriterTimeouts = [];

  const app = document.querySelector("#app");

  const skillById = Object.fromEntries(data.skills.map((skill) => [skill.id, skill]));
  const projectById = Object.fromEntries(data.projects.map((project) => [project.id, project]));

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function list(items, className = "") {
    return `<ul class="${className}">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
  }

  function skillLabel(id) {
    return skillById[id]?.label || id;
  }

  function skillButton(id, extraClass = "") {
    const selected = state.skills.has(id);
    return `<button class="chip ${selected ? "is-active" : ""} ${extraClass}" data-skill="${id}" type="button">${escapeHtml(
      skillLabel(id)
    )}</button>`;
  }

  function projectMatches(project) {
    const query = state.search.trim().toLowerCase();
    const selectedSkills = Array.from(state.skills);
    const haystack = [
      project.title,
      project.eyebrow,
      project.period,
      project.summary,
      project.impact,
      project.status,
      ...project.stack,
      ...project.skills.map(skillLabel)
    ]
      .join(" ")
      .toLowerCase();

    const skillMatch = selectedSkills.length === 0 || selectedSkills.every((skill) => project.skills.includes(skill));
    const queryMatch = !query || haystack.includes(query);

    return skillMatch && queryMatch;
  }

  function filteredProjects() {
    return data.projects.filter(projectMatches);
  }

  function renderHeader() {
    return `
      <header class="site-header">
        <a class="brand" href="#top" aria-label="Joshua Huang home">${escapeHtml(data.profile.title)}</a>
        <nav class="site-nav" aria-label="Primary navigation">
          <a href="#work">Work</a>
          <a href="#skill-map">Skill map</a>
          <a href="#timeline">Timeline</a>
          <a href="#first">FIRST</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
    `;
  }

  function renderHero() {
    return `
      <section class="hero section" id="top">
        <div class="hero-copy">
          <p class="eyebrow">${escapeHtml(data.profile.location)}</p>
          <h1 class="typewriter-title" data-typewriter-text="${escapeHtml(data.profile.title)}" aria-label="${escapeHtml(data.profile.title)}">
            <span class="typewriter-text">${escapeHtml(data.profile.title)}</span><span class="typewriter-cursor" aria-hidden="true">_</span>
          </h1>
          <p class="hero-role">${escapeHtml(data.profile.role)}</p>
          <p class="hero-pitch">${escapeHtml(data.profile.pitch)}</p>
          <div class="hero-actions">
            ${data.profile.links
              .map((link) => `<a class="button" href="${escapeHtml(link.href)}" target="_blank" rel="noreferrer">${escapeHtml(link.label)}</a>`)
              .join("")}
          </div>
        </div>
        <div class="hero-visual" aria-label="Joshua Huang portfolio signal panel">
          <div class="terminal-window">
            <div class="terminal-bar">
              <span></span><span></span><span></span>
            </div>
            <div class="terminal-lines">
              <p><span>const</span> focus = "problem_solver";</p>
              <p><span>ship</span>("robotics", "full_stack", "ai");</p>
              <p><span>measure</span>({ speed: "30min_to_6min", coverage: "+60%" });</p>
              <p><span>protect</span>("private product details");</p>
            </div>
          </div>
          <div class="stat-grid">
            ${data.profile.stats
              .map(
                (stat) => `
                  <div class="stat-card">
                    <strong>${escapeHtml(stat.value)}</strong>
                    <span>${escapeHtml(stat.label)}</span>
                  </div>
                `
              )
              .join("")}
          </div>
        </div>
      </section>
    `;
  }

  function renderProofPoints() {
    return `
      <section class="section" id="experience">
        <div class="section-heading">
          <p class="eyebrow">Professional proof</p>
          <h2>Engineering roles with measurable outcomes</h2>
        </div>
        <div class="experience-grid">
          ${data.experiences
            .map(
              (experience) => `
                <article class="experience-card">
                  <div>
                    <p class="eyebrow">${escapeHtml(experience.period)}</p>
                    <h3>${escapeHtml(experience.company)}</h3>
                    <p class="muted">${escapeHtml(experience.role)} - ${escapeHtml(experience.location)}</p>
                    <p>${escapeHtml(experience.summary)}</p>
                  </div>
                  ${list(experience.proof, "proof-list")}
                  <div class="chip-row">${experience.skills.map((skill) => skillButton(skill)).join("")}</div>
                </article>
              `
            )
            .join("")}
        </div>
      </section>
    `;
  }

  function renderEducation() {
    const education = data.education;
    return `
      <section class="section education-section" id="education">
        <div class="education-panel">
          <div>
            <p class="eyebrow">Education</p>
            <h2>${escapeHtml(education.degree)}</h2>
            <p>${escapeHtml(education.school)} - ${escapeHtml(education.location)} - ${escapeHtml(education.period)}</p>
          </div>
          <div>
            <p class="eyebrow">Coursework</p>
            <div class="stack-list course-list">
              ${education.coursework.map((course) => `<span>${escapeHtml(course)}</span>`).join("")}
            </div>
            <div class="chip-row compact">${education.skills.map((skill) => skillButton(skill)).join("")}</div>
          </div>
        </div>
      </section>
    `;
  }

  function renderFilters() {
    const grouped = data.skills.reduce((groups, skill) => {
      groups[skill.group] ||= [];
      groups[skill.group].push(skill);
      return groups;
    }, {});

    return `
      <div class="filter-panel">
        <div class="filter-search">
          <label for="project-search">Filter projects</label>
          <input id="project-search" type="search" placeholder="Search stack, project, impact..." value="${escapeHtml(state.search)}">
        </div>
        <div class="filter-groups">
          ${Object.entries(grouped)
            .map(
              ([group, skills]) => `
                <div class="filter-group">
                  <p>${escapeHtml(group)}</p>
                  <div class="chip-row">
                    ${skills.map((skill) => skillButton(skill.id)).join("")}
                  </div>
                </div>
              `
            )
            .join("")}
        </div>
        <button class="button secondary" type="button" data-clear-filters>Clear filters</button>
      </div>
    `;
  }

  function renderProjectCard(project) {
    return `
      <article class="project-card" id="project-${escapeHtml(project.id)}">
        <div class="project-media ${
          project.media.length ? `media-${escapeHtml(project.media[0].fit || "cover")}` : "is-placeholder"
        }">
          ${
            project.media[0]
              ? `<img src="${escapeHtml(project.media[0].src)}" alt="${escapeHtml(project.media[0].alt || project.title)}">`
              : `<div class="project-placeholder"><span>${project.private ? "Private" : "POC"}</span></div>`
          }
        </div>
        <div class="project-body">
          <div class="project-topline">
            <p class="eyebrow">${escapeHtml(project.eyebrow)}</p>
            <span>${escapeHtml(project.period)}</span>
          </div>
          <h3>${escapeHtml(project.title)}</h3>
          <p>${escapeHtml(project.summary)}</p>
          <p class="impact">${escapeHtml(project.impact)}</p>
          <div class="stack-list">${project.stack.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
          <div class="chip-row compact">${project.skills.map((skill) => skillButton(skill)).join("")}</div>
          <div class="project-actions">
            ${
              project.demo
                ? `<button class="text-button" type="button" data-demo="${escapeHtml(project.demo)}">Try concept demo</button>`
                : `<span class="privacy-note">Public details intentionally limited.</span>`
            }
            <span class="status-pill">${escapeHtml(project.status)}</span>
          </div>
        </div>
      </article>
    `;
  }

  function renderWork() {
    const projects = filteredProjects();
    return `
      <section class="section" id="work">
        <div class="section-heading split">
          <div>
            <p class="eyebrow">Portfolio system</p>
            <h2>Projects as evidence of problem solving</h2>
          </div>
          <p class="section-note">${projects.length} matching ${projects.length === 1 ? "project" : "projects"}</p>
        </div>
        ${renderFilters()}
        <div class="project-grid">
          ${projects.length ? projects.map(renderProjectCard).join("") : `<p class="empty-state">No projects match the current filters.</p>`}
        </div>
      </section>
    `;
  }

  function renderSkillMap() {
    const mapSkills = [
      "automation",
      "fullstack",
      "testing",
      "java",
      "python",
      "robotics",
      "ros",
      "perception",
      "flutter",
      "llm",
      "ai",
      "product"
    ];
    const mapProjects = data.projects.filter((project) => project.id !== "portfolio-system").slice(0, 9);
    const skillPositions = Object.fromEntries(mapSkills.map((id, index) => [id, { x: 120, y: 48 + index * 32 }]));
    const projectPositions = Object.fromEntries(mapProjects.map((project, index) => [project.id, { x: 700, y: 56 + index * 43 }]));
    const activeSkills = Array.from(state.skills);
    const lines = [];

    mapProjects.forEach((project) => {
      project.skills.forEach((skill) => {
        if (!skillPositions[skill]) return;
        const skillPoint = skillPositions[skill];
        const projectPoint = projectPositions[project.id];
        const isActive = activeSkills.length === 0 || activeSkills.includes(skill);
        lines.push(
          `<path class="${isActive ? "is-active" : ""}" d="M ${skillPoint.x + 88} ${skillPoint.y} C 330 ${skillPoint.y}, 470 ${projectPoint.y}, ${projectPoint.x - 108} ${projectPoint.y}" />`
        );
      });
    });

    return `
      <section class="section skill-section" id="skill-map">
        <div class="section-heading split">
          <div>
          <p class="eyebrow">Skillset map</p>
          <h2>Recruiter-friendly connections</h2>
        </div>
          <p class="section-note">Skills connect to concrete project, internship, and coursework evidence.</p>
        </div>
        <div class="map-layout">
          <div class="skill-map-card">
            <svg viewBox="0 0 820 440" role="img" aria-label="Skill to project connection map">
              <g class="map-lines">${lines.join("")}</g>
              <g>
                ${mapSkills
                  .map((id) => {
                    const pos = skillPositions[id];
                    const selected = state.skills.has(id);
                    return `
                      <g class="map-node ${selected ? "is-selected" : ""}" data-svg-skill="${id}" tabindex="0" role="button">
                        <rect x="${pos.x - 100}" y="${pos.y - 16}" width="188" height="28" rx="8"></rect>
                        <text x="${pos.x - 90}" y="${pos.y + 5}">${escapeHtml(skillLabel(id))}</text>
                      </g>
                    `;
                  })
                  .join("")}
              </g>
              <g>
                ${mapProjects
                  .map((project) => {
                    const pos = projectPositions[project.id];
                    return `
                      <g class="map-project">
                        <rect x="${pos.x - 116}" y="${pos.y - 18}" width="216" height="32" rx="8"></rect>
                        <text x="${pos.x - 104}" y="${pos.y + 4}">${escapeHtml(project.title)}</text>
                      </g>
                    `;
                  })
                  .join("")}
              </g>
            </svg>
          </div>
          <div class="connection-list">
            ${data.projects
              .filter((project) => project.id !== "portfolio-system")
              .map(
                (project) => `
                  <div class="connection-row">
                    <strong>${escapeHtml(project.title)}</strong>
                    <span>${project.skills.map(skillLabel).join(" / ")}</span>
                  </div>
                `
              )
              .join("")}
          </div>
        </div>
      </section>
    `;
  }

  function renderTimeline() {
    return `
      <section class="section" id="timeline">
        <div class="section-heading">
          <p class="eyebrow">Progression</p>
          <h2>A timeline from curiosity to applied systems</h2>
        </div>
        <div class="timeline">
          ${data.timeline
            .map((item) => {
              const project = item.projectId ? projectById[item.projectId] : null;
              return `
                <article class="timeline-item ${item.needsDate ? "needs-date" : ""}">
                  <div class="timeline-date">${escapeHtml(item.date)}</div>
                  <div class="timeline-content">
                    <h3>${escapeHtml(item.title)}</h3>
                    <p>${escapeHtml(item.body)}</p>
                    <div class="chip-row compact">${item.skills.map((skill) => skillButton(skill)).join("")}</div>
                    ${project ? `<a href="#project-${escapeHtml(project.id)}" class="inline-link">View project</a>` : ""}
                  </div>
                </article>
              `;
            })
            .join("")}
        </div>
      </section>
    `;
  }

  function renderFirstShowcase() {
    const showcase = data.firstShowcase;
    return `
      <section class="section first-section" id="first">
        <div class="section-heading split">
          <div>
            <p class="eyebrow">FIRST Robotics</p>
            <h2>${escapeHtml(showcase.title)}</h2>
          </div>
          <p class="section-note">${escapeHtml(showcase.body)}</p>
        </div>
        <div class="first-layout">
          <div class="first-awards">
            ${showcase.awards
              .map(
                (award) => `
                  <div class="award-row">
                    <span></span>
                    <p>${escapeHtml(award)}</p>
                  </div>
                `
              )
              .join("")}
          </div>
          <div class="first-media-grid">
            ${showcase.media
              .map((item) =>
                item.type === "image"
                  ? `
                    <figure class="media-tile">
                      <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.title)}">
                      <figcaption><strong>${escapeHtml(item.title)}</strong>${escapeHtml(item.caption)}</figcaption>
                    </figure>
                  `
                  : `
                    <figure class="media-tile placeholder-tile">
                      <div class="plus-mark">+</div>
                      <figcaption><strong>${escapeHtml(item.title)}</strong>${escapeHtml(item.caption)}</figcaption>
                    </figure>
                  `
              )
              .join("")}
          </div>
        </div>
      </section>
    `;
  }

  function renderAccoladesAndHobbies() {
    return `
      <section class="section side-by-side" id="life">
        <div>
          <div class="section-heading">
            <p class="eyebrow">Accolades</p>
            <h2>Signals beyond code</h2>
          </div>
          ${list(data.accolades, "accent-list")}
        </div>
        <div>
          <div class="section-heading">
            <p class="eyebrow">Hobbies</p>
            <h2>Systems thinking after hours</h2>
          </div>
          <div class="hobby-stack">
            ${data.hobbies
              .map(
                (hobby) => `
                  <article class="hobby-card">
                    <h3>${escapeHtml(hobby.title)}</h3>
                    <p>${escapeHtml(hobby.body)}</p>
                    <div class="chip-row compact">${hobby.skills.map((skill) => skillButton(skill)).join("")}</div>
                  </article>
                `
              )
              .join("")}
          </div>
        </div>
      </section>
    `;
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
  }

  function plotwebDemo() {
    const relationText = {
      alliance: "alliance",
      conflict: "conflict",
      secret: "secret"
    }[state.plotRelation];
    return `
      <div class="demo-panel">
        <div class="demo-copy">
          <p class="eyebrow">PlotWeb concept</p>
          <h3>Character relationship graph</h3>
          <p>A browser-native POC of the core interaction: map people, relationships, and plot pressure without exposing the original Flutter code.</p>
          <div class="segmented">
            ${["alliance", "conflict", "secret"]
              .map(
                (mode) =>
                  `<button type="button" data-relation="${mode}" class="${state.plotRelation === mode ? "is-active" : ""}">${mode}</button>`
              )
              .join("")}
          </div>
        </div>
        <div class="relationship-board ${escapeHtml(state.plotRelation)}">
          <svg viewBox="0 0 520 320" aria-label="Character relationship demo">
            <path class="rel-line primary" d="M 138 96 C 238 38, 312 44, 398 96"></path>
            <path class="rel-line secondary" d="M 134 224 C 220 278, 312 278, 394 224"></path>
            <path class="rel-line tertiary" d="M 120 112 C 82 166, 86 198, 126 222"></path>
            <path class="rel-line primary" d="M 402 112 C 442 168, 438 196, 398 220"></path>
            <g class="character-node"><circle cx="126" cy="96" r="44"></circle><text x="126" y="101">Mira</text></g>
            <g class="character-node"><circle cx="402" cy="96" r="44"></circle><text x="402" y="101">Ren</text></g>
            <g class="character-node"><circle cx="126" cy="224" r="44"></circle><text x="126" y="229">Kai</text></g>
            <g class="character-node"><circle cx="402" cy="224" r="44"></circle><text x="402" y="229">June</text></g>
            <text class="relation-label" x="260" y="164">${escapeHtml(relationText)}</text>
          </svg>
        </div>
      </div>
    `;
  }

  function timerDemo() {
    const progress = Math.max(0, Math.min(100, ((timer.duration - timer.remaining) / timer.duration) * 100));
    return `
      <div class="demo-panel">
        <div class="demo-copy">
          <p class="eyebrow">NHacks-IV concept</p>
          <h3>Exam pacing coach</h3>
          <p>A small version of the SAT/ACT timing workflow with section timing, live countdown, and pacing state.</p>
          <div class="segmented">
            <button type="button" data-section="35" class="${timer.duration === 35 * 60 ? "is-active" : ""}">Reading</button>
            <button type="button" data-section="45" class="${timer.duration === 45 * 60 ? "is-active" : ""}">English</button>
            <button type="button" data-section="60" class="${timer.duration === 60 * 60 ? "is-active" : ""}">Math</button>
          </div>
        </div>
        <div class="timer-card">
          <div class="timer-time">${formatTime(timer.remaining)}</div>
          <div class="timer-track"><span style="width: ${progress}%"></span></div>
          <div class="timer-actions">
            <button class="button" type="button" data-timer-toggle>${timer.running ? "Pause" : "Start"}</button>
            <button class="button secondary" type="button" data-timer-reset>Reset</button>
          </div>
        </div>
      </div>
    `;
  }

  function aiDemo() {
    const score = state.aiScore || { move: "Run evaluator", score: "--", pruned: "--" };
    const pieces = ["", "b", "", "w", "w", "", "b", "", "", "w", "", "", "", "", "b", "", "b", "", "", "w", "", "b", "", "", "", "", "w", "", "", "b", "", ""];
    return `
      <div class="demo-panel">
        <div class="demo-copy">
          <p class="eyebrow">LOA-AI concept</p>
          <h3>Search evaluator snapshot</h3>
          <p>This mock evaluator exposes the interaction shape without shipping project internals.</p>
          <button class="button" type="button" data-run-ai>Run evaluator</button>
        </div>
        <div class="ai-demo">
          <div class="mini-board">
            ${pieces.map((piece) => `<span class="${piece}">${piece ? "" : ""}</span>`).join("")}
          </div>
          <div class="ai-readout">
            <p><strong>Best move</strong><span>${escapeHtml(score.move)}</span></p>
            <p><strong>Heuristic</strong><span>${escapeHtml(score.score)}</span></p>
            <p><strong>Branches pruned</strong><span>${escapeHtml(score.pruned)}</span></p>
          </div>
        </div>
      </div>
    `;
  }

  function robotDemo() {
    return `
      <div class="demo-panel robot-demo">
        <div class="demo-copy">
          <p class="eyebrow">FIRST + MRover concept</p>
          <h3>Precision path overlay</h3>
          <p>A portfolio-safe visualization for future robot clips, autonomous paths, or lander alignment before/after media.</p>
        </div>
        <div class="field-visual">
          <img src="assets/frc-field.jpg" alt="Swerve simulator field">
          <svg viewBox="0 0 800 450" aria-hidden="true">
            <path d="M 92 338 C 182 260, 250 250, 330 298 S 506 348, 606 236 S 692 138, 732 110"></path>
            <circle cx="92" cy="338" r="11"></circle>
          </svg>
        </div>
      </div>
    `;
  }

  function drillDemo() {
    return `
      <div class="demo-panel">
        <div class="demo-copy">
          <p class="eyebrow">Novi Drill Client concept</p>
          <h3>Formation from coordinates</h3>
          <p>A lightweight reconstruction of the portfolio story: convert abstract coordinate data into a fast visual teaching aid.</p>
        </div>
        <div class="drill-demo">
          <img src="assets/drill-field.png" alt="Marching band field">
          <div class="drill-dots">
            ${[
              [18, 34],
              [28, 42],
              [38, 50],
              [48, 58],
              [58, 50],
              [68, 42],
              [78, 34]
            ]
              .map(([x, y], index) => `<span style="left:${x}%; top:${y}%">${index + 1}</span>`)
              .join("")}
          </div>
        </div>
      </div>
    `;
  }

  function messagingDemo() {
    return `
      <div class="demo-panel">
        <div class="demo-copy">
          <p class="eyebrow">Chatter AI concept</p>
          <h3>Rewrite suggestion stream</h3>
          <p>A static, source-free preview of the interaction pattern: draft, tone, and streamed alternatives.</p>
        </div>
        <div class="message-demo">
          <div class="bubble mine">can you review the rover logs tonight?</div>
          <div class="bubble ai">Could you review the rover logs tonight and flag anything that looks risky?</div>
          <div class="tone-row">
            <span>direct</span>
            <span>warm</span>
            <span>concise</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderDemo() {
    const demos = {
      plotweb: plotwebDemo,
      timer: timerDemo,
      ai: aiDemo,
      robot: robotDemo,
      drill: drillDemo,
      messaging: messagingDemo
    };
    return `
      <section class="section demo-section" id="demo">
        <div class="section-heading split">
          <div>
            <p class="eyebrow">Interactive proof of concept</p>
            <h2>Recruiters can touch the work</h2>
          </div>
          <div class="demo-tabs">
            ${[
              ["plotweb", "PlotWeb"],
              ["timer", "Exam timer"],
              ["drill", "Drill"],
              ["ai", "Game AI"],
              ["robot", "Robotics"],
              ["messaging", "LLM"]
            ]
              .map(
                ([id, label]) => `<button type="button" data-demo="${id}" class="${state.activeDemo === id ? "is-active" : ""}">${label}</button>`
              )
              .join("")}
          </div>
        </div>
        ${demos[state.activeDemo]()}
      </section>
    `;
  }

  function renderContact() {
    return `
      <footer class="section contact-section" id="contact">
        <div>
          <p class="eyebrow">Contact</p>
          <h2>Build the lever, measure the lift.</h2>
          <p>${escapeHtml(data.profile.role)}</p>
        </div>
        <div class="contact-links">
          ${data.profile.links
            .map((link) => `<a class="button" href="${escapeHtml(link.href)}" target="_blank" rel="noreferrer">${escapeHtml(link.label)}</a>`)
            .join("")}
        </div>
      </footer>
    `;
  }

  function render() {
    app.innerHTML = `
        ${renderHeader()}
      <main>
        ${renderHero()}
        ${renderEducation()}
        ${renderProofPoints()}
        ${renderWork()}
        ${renderSkillMap()}
        ${renderDemo()}
        ${renderTimeline()}
        ${renderFirstShowcase()}
        ${renderAccoladesAndHobbies()}
        ${renderContact()}
      </main>
    `;
    initTypewriter();
  }

  function clearTypewriterTimers() {
    window.clearInterval(typewriterInterval);
    typewriterInterval = null;
    typewriterTimeouts.forEach((timeout) => window.clearTimeout(timeout));
    typewriterTimeouts = [];
  }

  function scheduleTypewriter(callback, delay) {
    const timeout = window.setTimeout(callback, delay);
    typewriterTimeouts.push(timeout);
  }

  function initTypewriter() {
    clearTypewriterTimers();
    const title = document.querySelector("[data-typewriter-text]");
    const output = title?.querySelector(".typewriter-text");
    if (!title || !output) return;

    const text = title.dataset.typewriterText || "";
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduceMotion) {
      output.textContent = text;
      return;
    }

    const run = () => {
      output.textContent = "";
      let index = 0;
      const typeNext = () => {
        output.textContent = text.slice(0, index);
        if (index <= text.length) {
          index += 1;
          scheduleTypewriter(typeNext, 90);
        }
      };
      typeNext();
    };

    run();
    typewriterInterval = window.setInterval(run, 10000);
  }

  function updateTimerDom() {
    const time = document.querySelector(".timer-time");
    const progress = document.querySelector(".timer-track span");
    const toggle = document.querySelector("[data-timer-toggle]");
    if (!time || !progress || !toggle) return;
    time.textContent = formatTime(timer.remaining);
    progress.style.width = `${Math.max(0, Math.min(100, ((timer.duration - timer.remaining) / timer.duration) * 100))}%`;
    toggle.textContent = timer.running ? "Pause" : "Start";
  }

  function startTimer() {
    if (timer.interval) return;
    timer.running = true;
    updateTimerDom();
    timer.interval = window.setInterval(() => {
      timer.remaining = Math.max(0, timer.remaining - 1);
      if (timer.remaining === 0) stopTimer();
      updateTimerDom();
    }, 1000);
  }

  function stopTimer() {
    timer.running = false;
    window.clearInterval(timer.interval);
    timer.interval = null;
    updateTimerDom();
  }

  function resetTimer() {
    stopTimer();
    timer.remaining = timer.duration;
    updateTimerDom();
  }

  document.addEventListener("click", (event) => {
    const skill = event.target.closest("[data-skill], [data-svg-skill]");
    if (skill) {
      const id = skill.dataset.skill || skill.dataset.svgSkill;
      state.skills.has(id) ? state.skills.delete(id) : state.skills.add(id);
      render();
      return;
    }

    const demo = event.target.closest("[data-demo]");
    if (demo) {
      state.activeDemo = demo.dataset.demo;
      render();
      document.querySelector("#demo")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const clear = event.target.closest("[data-clear-filters]");
    if (clear) {
      state.skills.clear();
      state.search = "";
      render();
      return;
    }

    const relation = event.target.closest("[data-relation]");
    if (relation) {
      state.plotRelation = relation.dataset.relation;
      render();
      return;
    }

    const section = event.target.closest("[data-section]");
    if (section) {
      timer.duration = Number(section.dataset.section) * 60;
      timer.remaining = timer.duration;
      stopTimer();
      render();
      return;
    }

    if (event.target.closest("[data-timer-toggle]")) {
      timer.running ? stopTimer() : startTimer();
      return;
    }

    if (event.target.closest("[data-timer-reset]")) {
      resetTimer();
      return;
    }

    if (event.target.closest("[data-run-ai]")) {
      const moves = ["C3 -> F6", "B4 -> B7", "E2 -> H2", "G5 -> D5"];
      state.aiScore = {
        move: moves[Math.floor(Math.random() * moves.length)],
        score: `+${(Math.random() * 2 + 1.2).toFixed(2)}`,
        pruned: String(Math.floor(Math.random() * 180 + 90))
      };
      render();
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "project-search") {
      state.search = event.target.value;
      render();
      const input = document.querySelector("#project-search");
      input?.focus();
      input?.setSelectionRange(state.search.length, state.search.length);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const svgSkill = event.target.closest("[data-svg-skill]");
    if (!svgSkill) return;
    event.preventDefault();
    const id = svgSkill.dataset.svgSkill;
    state.skills.has(id) ? state.skills.delete(id) : state.skills.add(id);
    render();
  });

  render();

  // Typewriter effect for brand
  const brand = document.querySelector('.brand');
  const fullText = data.profile.title;
  let currentText = '';
  let cursorVisible = true;

  function updateDisplay() {
    brand.textContent = currentText + (cursorVisible ? '_' : '');
  }

  function blinkCursor() {
    cursorVisible = !cursorVisible;
    updateDisplay();
  }

  setInterval(blinkCursor, 500);

  let index = 0;
  let isDeleting = false;

  function type() {
    if (!isDeleting) {
      currentText = fullText.slice(0, index + 1);
      index++;
      if (index === fullText.length) {
        isDeleting = true;
        setTimeout(type, 10000);
        return;
      }
    } else {
      currentText = fullText.slice(0, index);
      index--;
      if (index === 0) {
        isDeleting = false;
        setTimeout(type, 500);
        return;
      }
    }
    updateDisplay();
    setTimeout(type, 100);
  }

  type();

  // Typewriter for hero title
  const heroTitle = document.querySelector('h1');
  const heroFullText = data.profile.title;
  let heroCurrentText = '';
  let heroCursorVisible = true;

  function updateHeroDisplay() {
    heroTitle.textContent = heroCurrentText + (heroCursorVisible ? '_' : '');
  }

  function blinkHeroCursor() {
    heroCursorVisible = !heroCursorVisible;
    updateHeroDisplay();
  }

  setInterval(blinkHeroCursor, 500);

  let heroIndex = 0;
  let heroIsDeleting = false;

  function heroType() {
    if (!heroIsDeleting) {
      heroCurrentText = heroFullText.slice(0, heroIndex + 1);
      heroIndex++;
      if (heroIndex === heroFullText.length) {
        heroIsDeleting = true;
        setTimeout(heroType, 10000);
        return;
      }
    } else {
      heroCurrentText = heroFullText.slice(0, heroIndex);
      heroIndex--;
      if (heroIndex === 0) {
        heroIsDeleting = false;
        setTimeout(heroType, 500);
        return;
      }
    }
    updateHeroDisplay();
    setTimeout(heroType, 100);
  }

  heroType();
})();
