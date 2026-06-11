const defaultLeadership = [
  { id: "scoutmaster", title: "Scoutmaster", name: "Abdalla Abdulmonem" },
  { id: "spl", title: "Senior Patrol Leader", name: "Hamad" },
  { id: "aspl", title: "Assistant Senior Patrol Leader", name: "Atta" },
];

const defaultPatrols = [
  { id: "mighty-hawks", name: "Mighty Hawks", leader: "" },
  { id: "king-cobras", name: "King Cobras", leader: "" },
  { id: "firebirds", name: "Firebirds", leader: "" },
];

const defaultAnnouncements = [
  {
    id: "weekly-meeting",
    title: "Weekly Troop Meeting",
    date: "Every Monday",
    body: "Join Troop 99 at MAPS Redmond from 6:30 PM to 8:30 PM.",
  },
  {
    id: "bring-uniform",
    title: "Bring Your Scout Spirit",
    date: "Reminder",
    body: "Scouts should come ready for activities, teamwork, and leadership practice.",
  },
];

const defaultPictures = [
  {
    id: "outings",
    name: "Outings",
    description: "Campouts, hikes, service trips, and outdoor adventures.",
    items: [],
  },
  {
    id: "meetings",
    name: "Meetings",
    description: "Weekly Monday meetings, activities, and leadership practice.",
    items: [],
  },
  {
    id: "adult-moments",
    name: "Adult Moments",
    description: "Photos of adult leaders, parents, and volunteer support.",
    items: [],
  },
  {
    id: "volunteer-work",
    name: "Volunteer Work",
    description: "Community service, MAPS support, and troop volunteer projects.",
    items: [],
  },
];

const storageKeys = {
  leadership: "maps-scouts-leadership",
  patrols: "maps-scouts-patrols",
  announcements: "maps-scouts-announcements",
  pictures: "maps-scouts-pictures",
};

const adminPassword = "1178";

const leadershipList = document.querySelector("#leadership-list");
const patrolList = document.querySelector("#patrol-list");
const announcementList = document.querySelector("#announcement-list");
const pictureList = document.querySelector("#picture-list");
const dialog = document.querySelector("#edit-dialog");
const form = document.querySelector("#edit-form");
const dialogTitle = document.querySelector("#dialog-title");
const primaryLabel = document.querySelector("#primary-label");
const primaryInput = document.querySelector("#primary-input");
const secondaryField = document.querySelector("#secondary-field");
const secondaryLabel = document.querySelector("#secondary-label");
const secondaryInput = document.querySelector("#secondary-input");
const cancelEdit = document.querySelector("#cancel-edit");
const pinDialog = document.querySelector("#pin-dialog");
const pinForm = document.querySelector("#pin-form");
const pinInput = document.querySelector("#pin-input");
const pinError = document.querySelector("#pin-error");
const cancelPin = document.querySelector("#cancel-pin");
const announcementDialog = document.querySelector("#announcement-dialog");
const announcementForm = document.querySelector("#announcement-form");
const announcementTitle = document.querySelector("#announcement-title");
const announcementDate = document.querySelector("#announcement-date");
const announcementBody = document.querySelector("#announcement-body");
const cancelAnnouncement = document.querySelector("#cancel-announcement");
const pictureDialog = document.querySelector("#picture-dialog");
const pictureForm = document.querySelector("#picture-form");
const pictureFolder = document.querySelector("#picture-folder");
const pictureTitle = document.querySelector("#picture-title");
const pictureUrl = document.querySelector("#picture-url");
const pictureCaption = document.querySelector("#picture-caption");
const cancelPicture = document.querySelector("#cancel-picture");
const pictureFolderDialog = document.querySelector("#picture-folder-dialog");
const folderDialogTitle = document.querySelector("#folder-dialog-title");
const folderDialogDescription = document.querySelector("#folder-dialog-description");
const folderDialogPictures = document.querySelector("#folder-dialog-pictures");
const folderAddPicture = document.querySelector("#folder-add-picture");
const closeFolder = document.querySelector("#close-folder");

let leadership = load(storageKeys.leadership, defaultLeadership);
leadership = leadership.filter((role) => role.id !== "scribe");
save(storageKeys.leadership, leadership);
let patrols = load(storageKeys.patrols, defaultPatrols);
let announcements = load(storageKeys.announcements, defaultAnnouncements);
let pictures = normalizePictureFolders(load(storageKeys.pictures, defaultPictures));
let activeEdit = null;
let pendingProtectedAction = null;
let activePictureFolderId = null;
let isAdmin = false;

function refreshDataFromStorage() {
  leadership = load(storageKeys.leadership, defaultLeadership).filter((role) => role.id !== "scribe");
  patrols = load(storageKeys.patrols, defaultPatrols);
  announcements = load(storageKeys.announcements, defaultAnnouncements);
  pictures = normalizePictureFolders(load(storageKeys.pictures, defaultPictures));
}

function load(key, fallback) {
  const saved = localStorage.getItem(key);

  if (!saved) {
    return clone(fallback);
  }

  try {
    return JSON.parse(saved);
  } catch {
    return clone(fallback);
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createId(prefix) {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizePictureFolders(savedPictures) {
  const folders = clone(defaultPictures);

  if (!Array.isArray(savedPictures)) {
    return folders;
  }

  if (savedPictures.every((folder) => Array.isArray(folder.items))) {
    return folders.map((folder) => {
      const savedFolder = savedPictures.find((item) => item.id === folder.id);
      return savedFolder ? { ...folder, items: savedFolder.items } : folder;
    });
  }

  const oldPictures = savedPictures
    .filter((picture) => picture.url)
    .map((picture) => ({
      id: picture.id || createId("picture"),
      title: picture.title || "Troop Photo",
      url: picture.url,
      caption: picture.caption || "",
    }));

  folders[0].items = oldPictures;
  return folders;
}

function requirePin(action) {
  if (isAdmin) {
    action();
    return;
  }

  pendingProtectedAction = () => {
    setAdminMode(true);
    action();
  };
  pinInput.value = "";
  pinError.hidden = true;
  pinDialog.showModal();
  pinInput.focus();
}

function setAdminMode(nextIsAdmin) {
  isAdmin = nextIsAdmin;
  document.body.classList.toggle("is-admin", isAdmin);

  renderAnnouncements();
  renderPictures();
  renderLeadership();
  renderPatrols();
  renderPictureFolderDialog();
}

function getPictureFolder(folderId) {
  return pictures.find((folder) => folder.id === folderId);
}

function renderLeadership() {
  leadershipList.innerHTML = leadership
    .map(
      (role) => `
        <article class="role-card">
          <div>
            <p class="role-title">${escapeHtml(role.title)}</p>
            <p class="role-name">${escapeHtml(role.name || "Open")}</p>
          </div>
          <button class="text-button admin-control" data-action="edit-role" data-id="${role.id}">
            Edit ${escapeHtml(role.title)}
          </button>
        </article>
      `,
    )
    .join("");
}

function renderPatrols() {
  patrolList.innerHTML = patrols
    .map(
      (patrol) => `
        <article class="patrol-card">
          <div>
            <p class="patrol-meta">Patrol</p>
            <p class="patrol-name">${escapeHtml(patrol.name)}</p>
            <p class="patrol-leader">
              <strong>Patrol Leader:</strong> ${escapeHtml(patrol.leader || "Open")}
            </p>
          </div>
          <div class="card-actions admin-control">
            <button class="text-button" data-action="edit-patrol" data-id="${patrol.id}">
              Edit
            </button>
            <button class="text-button danger" data-action="delete-patrol" data-id="${patrol.id}">
              Delete
            </button>
          </div>
        </article>
      `,
    )
    .join("");
}

function renderAnnouncements() {
  announcementList.innerHTML = announcements
    .map(
      (announcement) => `
        <article class="announcement-card">
          <div>
            <p class="announcement-date">${escapeHtml(announcement.date)}</p>
            <p class="announcement-title">${escapeHtml(announcement.title)}</p>
            <p class="announcement-body">${escapeHtml(announcement.body)}</p>
          </div>
          <div class="card-actions admin-control">
            <button class="text-button danger" data-action="delete-announcement" data-id="${announcement.id}">
              Delete
            </button>
          </div>
        </article>
      `,
    )
    .join("");
}

function renderPictures() {
  pictureList.innerHTML = pictures
    .map(
      (folder) => `
        <article class="picture-card picture-folder">
          <div>
            <div class="picture-frame">
              ${
                folder.items[0]?.url
                  ? `<img src="${escapeHtml(folder.items[0].url)}" alt="${escapeHtml(folder.items[0].title)}" />`
                  : `<div class="picture-placeholder">Folder</div>`
              }
            </div>
            <p class="picture-folder-label">Folder</p>
            <p class="picture-title">${escapeHtml(folder.name)}</p>
            <p class="picture-caption">${escapeHtml(folder.description)}</p>
            <p class="picture-count">${folder.items.length} ${folder.items.length === 1 ? "picture" : "pictures"}</p>
          </div>
          <div class="card-actions">
            <button class="text-button" data-action="open-folder" data-folder-id="${folder.id}">
              Open Folder
            </button>
            <button class="text-button admin-control" data-action="add-picture-folder" data-folder-id="${folder.id}">
              Add Picture
            </button>
          </div>
        </article>
      `,
    )
    .join("");
}

function renderPictureFolderDialog() {
  const folder = getPictureFolder(activePictureFolderId);

  if (!folder) {
    return;
  }

  folderDialogTitle.textContent = `${folder.name} (${folder.items.length})`;
  folderDialogDescription.textContent = folder.description;
  folderDialogPictures.innerHTML = folder.items.length
    ? folder.items
        .map(
          (picture) => `
            <article class="folder-dialog-photo">
              <img src="${escapeHtml(picture.url)}" alt="${escapeHtml(picture.title)}" />
              <div>
                <h3>${escapeHtml(picture.title)}</h3>
                <p>${escapeHtml(picture.caption)}</p>
                <button class="text-button danger admin-control" data-action="delete-picture" data-folder-id="${folder.id}" data-id="${picture.id}">
                  Delete Photo
                </button>
              </div>
            </article>
          `,
        )
        .join("")
    : `<p class="empty-folder">No pictures in this folder yet.</p>`;
}

function openPictureFolder(folderId) {
  activePictureFolderId = folderId;
  renderPictureFolderDialog();
  pictureFolderDialog.showModal();
}

function openRoleEditor(roleId) {
  const role = leadership.find((item) => item.id === roleId);

  activeEdit = { type: "role", id: roleId, authorized: true };
  dialogTitle.textContent = `Edit ${role.title}`;
  primaryLabel.textContent = "Position Title";
  primaryInput.value = role.title;
  secondaryLabel.textContent = "Leader Name";
  secondaryInput.value = role.name;
  secondaryField.hidden = false;
  secondaryInput.required = true;
  dialog.showModal();
  primaryInput.focus();
}

function openPatrolEditor(patrolId = null) {
  const patrol = patrols.find((item) => item.id === patrolId);

  activeEdit = { type: "patrol", id: patrolId, authorized: true };
  dialogTitle.textContent = patrol ? "Edit Patrol" : "Add Patrol";
  primaryLabel.textContent = "Patrol Name";
  primaryInput.value = patrol?.name ?? "";
  secondaryLabel.textContent = "Patrol Leader";
  secondaryInput.value = patrol?.leader ?? "";
  secondaryField.hidden = false;
  secondaryInput.required = false;
  dialog.showModal();
  primaryInput.focus();
}

function handleSubmit(event) {
  event.preventDefault();

  if (!activeEdit?.authorized) {
    dialog.close();
    return;
  }

  const primary = primaryInput.value.trim();
  const secondary = secondaryInput.value.trim();

  if (activeEdit.type === "role") {
    leadership = leadership.map((role) =>
      role.id === activeEdit.id ? { ...role, title: primary, name: secondary } : role,
    );
    save(storageKeys.leadership, leadership);
    renderLeadership();
  }

  if (activeEdit.type === "patrol") {
    if (activeEdit.id) {
      patrols = patrols.map((patrol) =>
        patrol.id === activeEdit.id
          ? { ...patrol, name: primary, leader: secondary }
          : patrol,
      );
    } else {
      patrols = [...patrols, { id: createId("patrol"), name: primary, leader: secondary }];
    }
    save(storageKeys.patrols, patrols);
    renderPatrols();
  }

  dialog.close();
  form.reset();
  activeEdit = null;
}

function deletePatrol(patrolId) {
  const patrol = patrols.find((item) => item.id === patrolId);
  const shouldDelete = confirm(`Delete the ${patrol.name} patrol?`);

  if (!shouldDelete) {
    return;
  }

  patrols = patrols.filter((item) => item.id !== patrolId);
  save(storageKeys.patrols, patrols);
  renderPatrols();
}

function openAnnouncementEditor() {
  announcementDialog.showModal();
  announcementTitle.focus();
}

function openPictureEditor(folderId = "outings") {
  pictureFolder.value = folderId;
  pictureDialog.showModal();
  pictureTitle.focus();
}

function handleAnnouncementSubmit(event) {
  event.preventDefault();

  announcements = [
    {
      id: createId("announcement"),
      title: announcementTitle.value.trim(),
      date: announcementDate.value.trim(),
      body: announcementBody.value.trim(),
    },
    ...announcements,
  ];
  save(storageKeys.announcements, announcements);
  renderAnnouncements();
  announcementDialog.close();
  announcementForm.reset();
}

function handlePictureSubmit(event) {
  event.preventDefault();

  pictures = pictures.map((folder) =>
    folder.id === pictureFolder.value
      ? {
          ...folder,
          items: [
            {
              id: createId("picture"),
              title: pictureTitle.value.trim(),
              url: pictureUrl.value.trim(),
              caption: pictureCaption.value.trim(),
            },
            ...folder.items,
          ],
        }
      : folder,
  );
  save(storageKeys.pictures, pictures);
  renderPictures();
  renderPictureFolderDialog();
  pictureDialog.close();
  pictureForm.reset();
}

function deleteAnnouncement(announcementId) {
  const announcement = announcements.find((item) => item.id === announcementId);
  const shouldDelete = confirm(`Delete "${announcement.title}"?`);

  if (!shouldDelete) {
    return;
  }

  announcements = announcements.filter((item) => item.id !== announcementId);
  save(storageKeys.announcements, announcements);
  renderAnnouncements();
}

function deletePicture(folderId, pictureId) {
  const folder = pictures.find((item) => item.id === folderId);
  const picture = folder.items.find((item) => item.id === pictureId);
  const shouldDelete = confirm(`Delete "${picture.title}"?`);

  if (!shouldDelete) {
    return;
  }

  pictures = pictures.map((item) =>
    item.id === folderId
      ? { ...item, items: item.items.filter((pictureItem) => pictureItem.id !== pictureId) }
      : item,
  );
  save(storageKeys.pictures, pictures);
  renderPictures();
  renderPictureFolderDialog();
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

leadershipList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action='edit-role']");

  if (button) {
    requirePin(() => openRoleEditor(button.dataset.id));
  }
});

patrolList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");

  if (!button) {
    return;
  }

  if (button.dataset.action === "edit-patrol") {
    requirePin(() => openPatrolEditor(button.dataset.id));
  }

  if (button.dataset.action === "delete-patrol") {
    requirePin(() => deletePatrol(button.dataset.id));
  }
});

document.querySelector("#add-patrol").addEventListener("click", () => {
  requirePin(() => openPatrolEditor());
});

document.querySelector("#reset-leadership").addEventListener("click", () => {
  requirePin(() => {
    leadership = clone(defaultLeadership);
    save(storageKeys.leadership, leadership);
    renderLeadership();
  });
});

document.querySelector("#add-announcement").addEventListener("click", () => {
  requirePin(() => openAnnouncementEditor());
});

document.querySelector("#add-picture").addEventListener("click", () => {
  requirePin(() => openPictureEditor());
});

announcementList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action='delete-announcement']");

  if (button) {
    requirePin(() => deleteAnnouncement(button.dataset.id));
  }
});

pictureList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");

  if (!button) {
    return;
  }

  if (button.dataset.action === "open-folder") {
    openPictureFolder(button.dataset.folderId);
  }

  if (button.dataset.action === "add-picture-folder") {
    requirePin(() => openPictureEditor(button.dataset.folderId));
  }
});

folderAddPicture.addEventListener("click", () => {
  requirePin(() => openPictureEditor(activePictureFolderId || "outings"));
});

folderDialogPictures.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action='delete-picture']");

  if (button) {
    requirePin(() => deletePicture(button.dataset.folderId, button.dataset.id));
  }
});

closeFolder.addEventListener("click", () => pictureFolderDialog.close());
pictureFolderDialog.addEventListener("close", () => {
  activePictureFolderId = null;
});

cancelEdit.addEventListener("click", () => {
  activeEdit = null;
  dialog.close();
});
dialog.addEventListener("close", () => {
  activeEdit = null;
});
form.addEventListener("submit", handleSubmit);
announcementForm.addEventListener("submit", handleAnnouncementSubmit);
pictureForm.addEventListener("submit", handlePictureSubmit);
cancelAnnouncement.addEventListener("click", () => {
  announcementDialog.close();
  announcementForm.reset();
});
cancelPicture.addEventListener("click", () => {
  pictureDialog.close();
  pictureForm.reset();
});
pinForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (pinInput.value !== adminPassword) {
    pinError.hidden = false;
    pinInput.select();
    return;
  }

  const action = pendingProtectedAction;
  pendingProtectedAction = null;
  pinDialog.close();
  pinForm.reset();

  if (action) {
    action();
  }
});
cancelPin.addEventListener("click", () => {
  pendingProtectedAction = null;
  pinDialog.close();
  pinForm.reset();
});
pinDialog.addEventListener("close", () => {
  pinError.hidden = true;
});

window.addEventListener("storage", (event) => {
  if (!Object.values(storageKeys).includes(event.key)) {
    return;
  }

  refreshDataFromStorage();
  renderAnnouncements();
  renderPictures();
  renderLeadership();
  renderPatrols();
  renderPictureFolderDialog();
});

setAdminMode(false);
