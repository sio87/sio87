(() => {
  const USERNAME = "sio87";
  const FEATURED = [
    { name: "sio", fallback: "Portfolio" },
    { name: "pyprojectsmin", fallback: "Basic Python cinema reservation" },
    { name: "tulips", fallback: "HTML project" }
  ];

  const $ = (id) => document.getElementById(id);
  const number = (value) => new Intl.NumberFormat().format(Number(value || 0));

  function setText(id, value) {
    const node = $(id);
    if (node) node.textContent = value;
  }

  async function fetchJSON(url) {
    const response = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
    return response.json();
  }

  function renderRepos(repositories) {
    const grid = $("repo-grid");
    if (!grid) return;
    const byName = new Map(repositories.map((repo) => [repo.name, repo]));
    grid.replaceChildren();

    FEATURED.forEach((featured) => {
      const repo = byName.get(featured.name);
      const card = document.createElement("a");
      card.className = "repo-card glass-card";
      card.href = `https://github.com/${USERNAME}/${featured.name}`;
      card.target = "_blank";
      card.rel = "noreferrer";

      const top = document.createElement("div");
      top.className = "repo-top";
      const folder = document.createElement("span");
      folder.className = "repo-folder";
      folder.textContent = "▰";
      const name = document.createElement("span");
      name.className = "repo-name";
      name.textContent = featured.name;
      const arrow = document.createElement("span");
      arrow.className = "repo-arrow";
      arrow.textContent = "↗";
      top.append(folder, name, arrow);

      const description = document.createElement("p");
      description.textContent = (repo && repo.description) || featured.fallback;
      const meta = document.createElement("div");
      meta.className = "repo-meta";
      const language = document.createElement("span");
      language.textContent = (repo && repo.language) || "SOURCE";
      const stars = document.createElement("span");
      stars.textContent = `★ ${number(repo && repo.stargazers_count)}   ·   Forks ${number(repo && repo.forks_count)}`;
      meta.append(language, stars);
      card.append(top, description, meta);
      grid.append(card);
    });
  }

  function eventDescription(event) {
    const repo = event.repo && event.repo.name ? event.repo.name.replace(`${USERNAME}/`, "") : "a repository";
    switch (event.type) {
      case "PushEvent": {
        const commits = event.payload && event.payload.commits ? event.payload.commits.length : 0;
        return { title: `Pushed updates to ${repo}`, detail: `${commits || "New"} commit${commits === 1 ? "" : "s"}` };
      }
      case "CreateEvent": return { title: `Created something in ${repo}`, detail: `Reference: ${(event.payload && event.payload.ref_type) || "repository activity"}` };
      case "WatchEvent": return { title: `Starred ${repo}`, detail: "Repository starred" };
      case "ForkEvent": return { title: `Forked ${repo}`, detail: "Repository forked" };
      case "IssuesEvent": return { title: `Issue activity in ${repo}`, detail: (event.payload && event.payload.action) || "Issue update" };
      case "PullRequestEvent": return { title: `Pull request activity in ${repo}`, detail: (event.payload && event.payload.action) || "Pull request update" };
      case "PublicEvent": return { title: `${repo} is now public`, detail: "Repository visibility changed" };
      default: return { title: `${event.type.replace("Event", "")} · ${repo}`, detail: "Public GitHub activity" };
    }
  }

  function renderEvents(events) {
    const list = $("event-list");
    if (!list) return;
    const visible = events.filter((event) => event.type !== "PushEvent" || (event.payload && event.payload.commits)).slice(0, 5);
    if (!visible.length) return;
    list.replaceChildren();

    visible.forEach((event) => {
      const description = eventDescription(event);
      const row = document.createElement("div");
      row.className = "event-row";
      const marker = document.createElement("span");
      marker.className = "event-marker";
      const body = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = description.title;
      const detail = document.createElement("small");
      detail.textContent = description.detail;
      const time = document.createElement("time");
      const date = new Date(event.created_at);
      time.dateTime = date.toISOString();
      time.textContent = date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
      body.append(title, detail, time);
      row.append(marker, body);
      list.append(row);
    });
  }

  async function loadGitHubData() {
    setText("api-status", "CONNECTING TO GITHUB API...");
    setText("connection-label", "REMOTE NODE // CONNECTING");

    try {
      const [user, repositories, events] = await Promise.all([
        fetchJSON(`https://api.github.com/users/${USERNAME}`),
        fetchJSON(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated`),
        fetchJSON(`https://api.github.com/users/${USERNAME}/events/public?per_page=10`)
      ]);

      const stars = repositories.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);
      const forks = repositories.reduce((sum, repo) => sum + (repo.forks_count || 0), 0);
      setText("stat-repos", number(user.public_repos));
      setText("stat-followers", number(user.followers));
      setText("stat-stars", number(stars));
      setText("stat-forks", number(forks));
      renderRepos(repositories);
      renderEvents(events);
      setText("api-status", "GITHUB API // CONNECTED");
      setText("connection-label", "REMOTE NODE // ONLINE");
    } catch (error) {
      setText("api-status", "API UNAVAILABLE // FALLBACK MODE");
      setText("connection-label", "LOCAL NODE // STANDBY");
      console.warn("Could not load GitHub profile data:", error);
    } finally {
      setText("last-sync", new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }
  }

  function setupNavigation() {
    const button = $("menu-toggle");
    const menu = $("main-nav-mobile");
    if (!button || !menu) return;
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      button.setAttribute("aria-label", expanded ? "Open navigation" : "Close navigation");
      menu.hidden = expanded;
    });
    menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Open navigation");
    }));
  }

  setText("year", new Date().getFullYear());
  setupNavigation();
  loadGitHubData();
})();
