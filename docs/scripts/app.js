const COPIED_MESSAGE_MILLISECONDS = 1000 * 2;

const listingName = document.getElementById("listingName");
const listingDescription = document.getElementById("listingDescription");
const listingAuthor = document.getElementById("listingAuthor");
const listingUrl = document.getElementById("listingUrl");
const addButton = document.getElementById("addButton");
const copyButton = document.getElementById("copyButton");
const message = document.getElementById("message");
const packageList = document.getElementById("packages");
const packageTemplate = document.getElementById("packageTemplate");
const searchInput = document.getElementById("searchInput");

async function showListing() {
  const response = await fetch("./index.json");
  if (!response.ok) {
    throw new Error(`the server answered ${response.status}`);
  }

  const listing = await response.json();
  fillHeader(listing);

  for (const { versions } of Object.values(listing.packages)) {
    packageList.append(createCard(sortNewestFirst(versions)));
  }

  filterPackages();
}

function fillHeader(listing) {
  document.title = listing.name;
  listingName.textContent = listing.name;
  listingDescription.textContent = listing.description;
  listingAuthor.textContent = listing.author;
  listingAuthor.href = listing.authorUrl;
  listingUrl.value = listing.url;
  addButton.href = `vcc://vpm/addRepo?url=${encodeURIComponent(listing.url)}`;
}

// Compares the numbers as numbers, so 0.1.10 is newer than 0.1.9
function sortNewestFirst(versions) {
  return Object.values(versions).sort((first, second) =>
    second.version.localeCompare(first.version, undefined, { numeric: true }));
}

function createCard([latest, ...olderVersions]) {
  const card = packageTemplate.content.cloneNode(true).firstElementChild;
  card.dataset.searchText = `${latest.displayName} ${latest.name} ${latest.description}`.toLowerCase();

  card.querySelector(".name").textContent = latest.displayName;
  card.querySelector(".version").textContent = latest.version;
  card.querySelector(".unity").textContent = `Unity ${latest.unity}`;
  card.querySelector(".description").textContent = latest.description;
  card.querySelector(".id").textContent = latest.name;

  // The zip is in a release of the package's repository
  const [repositoryUrl] = latest.url.split("/releases/");
  setLink(card.querySelector(".download"), latest.url);
  setLink(card.querySelector(".documentation"), latest.documentationUrl);
  setLink(card.querySelector(".changelog"), latest.changelogUrl);
  setLink(card.querySelector(".repository"), repositoryUrl);

  const dependencies = Object.entries(latest.vpmDependencies);
  fillList(card.querySelector(".dependencies"), dependencies.map(([name, version]) => `${name} ${version}`));
  fillList(card.querySelector(".olderVersions"), olderVersions.map(createDownloadLink));
  return card;
}

function setLink(link, url) {
  link.hidden = !url;
  link.href = url;
}

function createDownloadLink({ version, url }) {
  const link = document.createElement("a");
  link.textContent = version;
  link.href = url;
  return link;
}

function fillList(details, contents) {
  details.hidden = contents.length === 0;

  for (const content of contents) {
    const item = document.createElement("li");
    item.append(content);
    details.querySelector("ul").append(item);
  }
}

function filterPackages() {
  const search = searchInput.value.trim().toLowerCase();
  const cards = [...packageList.children];

  for (const card of cards) {
    card.hidden = !card.dataset.searchText.includes(search);
  }

  message.hidden = cards.some((card) => !card.hidden);
  message.textContent = cards.length === 0 ? "There are no packages yet." : "No package matches the search.";
}

async function copyListingUrl() {
  await navigator.clipboard.writeText(listingUrl.value);
  copyButton.textContent = "Copied";
  setTimeout(() => { copyButton.textContent = "Copy"; }, COPIED_MESSAGE_MILLISECONDS);
}

copyButton.addEventListener("click", copyListingUrl);

try {
  await showListing();
  searchInput.addEventListener("input", filterPackages);
}
catch (error) {
  console.error(error);
  message.textContent = `The package list (index.json) could not be loaded: ${error.message}`;
}
