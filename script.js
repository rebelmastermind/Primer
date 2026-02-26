const GITHUB_USERNAME = "rebelmastermind";
const PINNED_SOURCES = [
  `https://gh-pinned-repos.egoist.dev/?username=${GITHUB_USERNAME}`,
  `https://pinned.berrysauce.dev/get/${GITHUB_USERNAME}`,
];
const FALLBACK_PROJECT_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2300ffff' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 8.5 12 13 3 8.5'/%3E%3Cpath d='M3 8.5 12 4l9 4.5v7L12 20l-9-4.5v-7Z'/%3E%3Cpath d='M12 13v7'/%3E%3C/svg%3E";

function extractRepoFromUrl(value) {
  if (typeof value !== "string") {
    return null;
  }

  const match = value.match(
    new RegExp(`github\\.com/${GITHUB_USERNAME}/([^/?#]+)`, "i"),
  );
  return match ? match[1] : null;
}

function toPinnedRepoName(item) {
  if (!item) {
    return null;
  }

  if (typeof item === "string") {
    return extractRepoFromUrl(item) ?? item;
  }

  return (
    item.repo ??
    item.name ??
    item.repoName ??
    item.repository ??
    item.repo_name ??
    extractRepoFromUrl(item.link) ??
    extractRepoFromUrl(item.url)
  );
}

function normalizePinnedProjects(payload) {
  const rawItems = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.items)
        ? payload.items
        : Array.isArray(payload?.pinnedRepos)
          ? payload.pinnedRepos
          : [];

  return rawItems
    .map(toPinnedRepoName)
    .filter((name) => typeof name === "string" && name.trim().length > 0)
    .map((name) => name.trim());
}

async function fetchPinnedProjects() {
  for (const source of PINNED_SOURCES) {
    try {
      const response = await fetch(source);

      if (!response.ok) {
        continue;
      }

      const payload = await response.json();
      const projects = normalizePinnedProjects(payload);

      if (projects.length > 0) {
        return projects;
      }
    } catch (error) {
      console.error(`Pinned source failed: ${source}`, error);
    }
  }

  return [];
}

function createProjectItem(repoName) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  const icon = document.createElement("img");
  const title = document.createElement("span");

  link.className = "project-link";
  link.href = `https://github.com/${GITHUB_USERNAME}/${repoName}`;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  icon.className = "project-icon";
  icon.src = `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repoName}/main/icons/${repoName}_icon.svg`;
  icon.alt = `${repoName} icon`;
  icon.loading = "lazy";
  icon.onerror = () => {
    icon.onerror = null;
    icon.src = FALLBACK_PROJECT_ICON;
  };

  title.textContent = repoName;

  link.append(icon, title);
  item.appendChild(link);
  return item;
}

async function loadPinnedProjects() {
  const list = document.getElementById("projects-list");

  if (!list) {
    return;
  }

  const loading = document.getElementById("projects-loading");

  try {
    const pinnedProjects = await fetchPinnedProjects();

    if (loading) {
      loading.remove();
    }

    if (pinnedProjects.length === 0) {
      const emptyItem = document.createElement("li");
      emptyItem.textContent = "No pinned projects found.";
      list.appendChild(emptyItem);
      return;
    }

    for (const repoName of pinnedProjects) {
      const projectItem = createProjectItem(repoName);
      list.appendChild(projectItem);
    }
  } catch (error) {
    console.error(error);

    if (loading) {
      loading.textContent = "Pinned projects are temporarily unavailable.";
    }
  }
}

loadPinnedProjects();
