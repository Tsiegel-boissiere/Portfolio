const desktop = document.getElementById('desktop');
const items = document.querySelectorAll('.item');
const windows = document.querySelectorAll('.window');
const clock = document.querySelector('.clock');

// Les fenêtres ouvertes, de la plus basse à la plus haute. Les z-index sont recalculés
// à chaque fois (20, 21, 22...) : ils restent petits et ne passent jamais devant la
// barre de menus (z-index 1000), même après des centaines de clics.
let windowStack = [];

// Sur un écran tactile, le double-clic n'est pas fiable : on retient le type du dernier
// appui (souris, doigt, stylet) pour ouvrir d'un simple appui au doigt.
let lastPointerType = 'mouse';
document.addEventListener('pointerdown', (event) => {
  lastPointerType = event.pointerType;
}, true);

function isTouch() {
  return lastPointerType === 'touch';
}

function unselectAll() {
  items.forEach((item) => item.classList.remove('item-selected'));
}

function selectItem(item) {
  unselectAll();
  item.classList.add('item-selected');
}

function focusWindow(windowElement) {
  windowStack = windowStack.filter((item) => item !== windowElement);
  windowStack.push(windowElement);
  windowStack.forEach((item, index) => {
    item.style.zIndex = 20 + index;
  });
  windows.forEach((item) => item.classList.toggle('unfocused', item !== windowElement));
}

function openWindow(id) {
  const windowElement = document.getElementById(id);
  if (!windowElement || !windowElement.matches('.window')) return;

  windowElement.classList.remove('minimized');
  windowElement.classList.remove('closeAnim');
  windowElement.classList.add('open');
  focusWindow(windowElement);
  loadGame(windowElement);
}

function closeWindow(windowElement) {
    if (windowElement.classList.contains('closeAnim')) return;   // déjà en train de se fermer
  windowElement.classList.add('closeAnim');
  windowElement.addEventListener('animationend', () => {
    windowElement.classList.remove('open', 'closeAnim');      // fin de l'animation : on cache vraiment
  }, { once: true });
  unloadGame(windowElement);
  unselectAll();

  // la fenêtre qui était juste en dessous redevient la fenêtre active
  windowStack = windowStack.filter((item) => item !== windowElement);
  const topWindow = windowStack[windowStack.length - 1];
  if (topWindow) focusWindow(topWindow);
}

function closeProject(id) {
  document.querySelectorAll('.project-detail-window.open, .gdd-window.open, .game-window.open, .figma-window.open, .cinema-window.open')
    .forEach((item) => {
      if (item.id !== id) closeWindow(item);
    });
  openWindow(id);
}

// Jeux intégrés : le jeu ne se charge qu'à l'ouverture de sa fenêtre (data-src -> src)
// et se décharge à la fermeture, pour couper la musique et la boucle du jeu.
function loadGame(windowElement) {
  const frame = windowElement.querySelector('iframe[data-src]');
  if (!frame) return;
  if (!frame.getAttribute('src')) {
    frame.src = frame.dataset.src;
    frame.addEventListener('load', () => {
      if (frame.getAttribute('src')) frame.focus();
    }, { once: true });
  } else {
    frame.focus();
  }
}

function unloadGame(windowElement) {
  const frame = windowElement.querySelector('iframe[data-src]');
  if (frame) frame.removeAttribute('src');
}

// Un clic dans un iframe ne remonte pas jusqu'à la page : quand la page perd le focus
// au profit d'un jeu, on met sa fenêtre au premier plan.
window.addEventListener('blur', () => {
  const active = document.activeElement;
  if (active && active.tagName === 'IFRAME') {
    const windowElement = active.closest('.window');
    if (windowElement) focusWindow(windowElement);
  }
});

items.forEach((item) => {
  item.addEventListener('click', () => {
    selectItem(item);
    if (isTouch()) openWindow(item.dataset.window);   // au doigt : un seul appui suffit
  });
  item.addEventListener('dblclick', () => openWindow(item.dataset.window));
  item.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') openWindow(item.dataset.window);   // au clavier : Entrée
  });
});

desktop.addEventListener('click', (event) => {
  if (!event.target.closest('.item')) {
    unselectAll();
  }
});

function updateClock() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  clock.textContent = `${hours}:${minutes}`;
}

updateClock();
setInterval(updateClock, 1000);

const menus = document.querySelectorAll('.menu');

function closeAllMenus() {
  menus.forEach((menu) => menu.classList.remove('open'));
  document.querySelector('.dropdown-section .dropdown-menu').parentElement.classList.remove('open');
}

menus.forEach((menu) => {
  const button = menu.querySelector('.button-menu');
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    const wasOpen = menu.classList.contains('open');
    closeAllMenus();
    if (!wasOpen) menu.classList.add('open');
  });
});

document.addEventListener('click', closeAllMenus);

document.querySelector('.dropdown-section .dropdown-menu').previousElementSibling.addEventListener('click', (event) => {
  event.stopPropagation();
  event.target.parentElement.classList.toggle('open');
});

document.querySelectorAll('.dropdown-section .dropdown-menu .menu-option').forEach((item) => {
  item.addEventListener('click', () => {
    document.documentElement.style.setProperty('--desktop-color', item.style.getPropertyValue('--desktop-color'));
    document.querySelector('.dropdown-section .dropdown-menu .checked').classList.remove('checked');
    item.classList.add('checked');
  });
});

document.querySelector('.dropdown-section .dropdown-menu + .menu-option').addEventListener('click', () => {
  document.querySelector('.dropdown-section .dropdown-menu .menu-option').click();
});

const projectEntries = document.querySelectorAll('.project-entry');

projectEntries.forEach((entry) => {
  entry.addEventListener('click', () => {
    projectEntries.forEach((item) => item.classList.remove('selected'));
    entry.classList.add('selected');
    if (isTouch()) closeProject(entry.dataset.window);
  });

  entry.addEventListener('dblclick', () => closeProject(entry.dataset.window));
  entry.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') closeProject(entry.dataset.window);
  });
});

document.querySelectorAll('.open-gdd-button').forEach((button) => {
  button.addEventListener('click', () => openWindow(button.dataset.window));
});

windows.forEach((windowElement) => {
  windowElement.addEventListener('pointerdown', () => focusWindow(windowElement));

  const closeButton = windowElement.querySelector('.close-button');
  if (closeButton) {
    closeButton.addEventListener('click', () => closeWindow(windowElement));
  }

  const titlebar = windowElement.querySelector('.titlebar');
  if (!titlebar) return;

  let offsetX = 0;
  let offsetY = 0;

  function onMove(event) {
    const bounds = desktop.getBoundingClientRect();
    const maxLeft = Math.max(bounds.left, bounds.right - windowElement.offsetWidth);
    const maxTop = Math.max(bounds.top, bounds.bottom - windowElement.offsetHeight);
    const left = Math.max(bounds.left, Math.min(event.clientX - offsetX, maxLeft));
    const top = Math.max(bounds.top, Math.min(event.clientY - offsetY, maxTop));
    windowElement.style.left = `${left}px`;
    windowElement.style.top = `${top}px`;
  }

  function stopDragging(event) {
    if (titlebar.hasPointerCapture(event.pointerId)) {
      titlebar.releasePointerCapture(event.pointerId);
    }
    titlebar.removeEventListener('pointermove', onMove);
    titlebar.removeEventListener('pointerup', stopDragging);
    titlebar.removeEventListener('pointercancel', stopDragging);
  }

  titlebar.addEventListener('pointerdown', (event) => {
    if (event.target.closest('.window-button')) return;
    if (windowElement.classList.contains('maximized')) return;

    const bounds = windowElement.getBoundingClientRect();
    offsetX = event.clientX - bounds.left;
    offsetY = event.clientY - bounds.top;
    titlebar.setPointerCapture(event.pointerId);
    titlebar.addEventListener('pointermove', onMove);
    titlebar.addEventListener('pointerup', stopDragging);
    titlebar.addEventListener('pointercancel', stopDragging);

    
  });

  

  

  const resizeHandle = windowElement.querySelector('.resize-handle');
  if (resizeHandle) {
    let startX = 0;
    let startY = 0;
    let startWidth = 0;
    let startHeight = 0;

    function onResize(event) {
      const bounds = desktop.getBoundingClientRect();
      const windowBounds = windowElement.getBoundingClientRect();
      const maxWidth = Math.max(1, bounds.right - windowBounds.left);
      const maxHeight = Math.max(1, bounds.bottom - windowBounds.top);
      const minWidth = Math.min(220, maxWidth);
      const minHeight = Math.min(120, maxHeight);
      const width = Math.max(minWidth, Math.min(startWidth + event.clientX - startX, maxWidth));
      const height = Math.max(minHeight, Math.min(startHeight + event.clientY - startY, maxHeight));
      windowElement.style.width = `${width}px`;
      windowElement.style.height = `${height}px`;
    }

    function stopResizing(event) {
      if (resizeHandle.hasPointerCapture(event.pointerId)) {
        resizeHandle.releasePointerCapture(event.pointerId);
      }
      resizeHandle.removeEventListener('pointermove', onResize);
      resizeHandle.removeEventListener('pointerup', stopResizing);
      resizeHandle.removeEventListener('pointercancel', stopResizing);
    }

    resizeHandle.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      if (windowElement.classList.contains('maximized')) return;

      const bounds = windowElement.getBoundingClientRect();
      startX = event.clientX;
      startY = event.clientY;
      startWidth = bounds.width;
      startHeight = bounds.height;
      resizeHandle.setPointerCapture(event.pointerId);
      resizeHandle.addEventListener('pointermove', onResize);
      resizeHandle.addEventListener('pointerup', stopResizing);
      resizeHandle.addEventListener('pointercancel', stopResizing);
    });
  }
});

function toggleMinimize(win) {
  if (win.classList.contains('minimized')) {
    win.classList.remove('minimized');
  } else {
    win.classList.remove('maximized');
    win.classList.add('minimized');
  }
  updateWindowButtonLabels(win);
}

function toggleMaximize(win) {
  if (win.classList.contains('maximized')) {
    win.classList.remove('maximized');
  } else {
    win.classList.remove('minimized');
    win.classList.add('maximized');
  }
  updateWindowButtonLabels(win);
}

function updateWindowButtonLabels(win) {
  const maximizeButton = win.querySelector('.maximize-button');
  const minimizeButton = win.querySelector('.minimize-button');
  maximizeButton.setAttribute('aria-label', win.classList.contains('maximized') ? 'Restaurer' : 'Agrandir');
  minimizeButton.setAttribute('aria-label', win.classList.contains('minimized') ? 'Restaurer' : 'Réduire');
}

windows.forEach((win) => {
  win.querySelector('.minimize-button')
     .addEventListener('click', () => toggleMinimize(win));
  win.querySelector('.maximize-button')
     .addEventListener('click', () => toggleMaximize(win));
});

// Quand la fenêtre du navigateur rétrécit, une fenêtre déplacée à la main peut se
// retrouver hors de l'écran : on la ramène dans le bureau.
function keepInDesktop(windowElement) {
  if (!windowElement.style.left) return;   // jamais déplacée : sa position vient du CSS

  const bounds = desktop.getBoundingClientRect();
  const windowBounds = windowElement.getBoundingClientRect();
  const maxLeft = Math.max(bounds.left, bounds.right - windowBounds.width);
  const maxTop = Math.max(bounds.top, bounds.bottom - windowBounds.height);
  windowElement.style.left = `${Math.max(bounds.left, Math.min(windowBounds.left, maxLeft))}px`;
  windowElement.style.top = `${Math.max(bounds.top, Math.min(windowBounds.top, maxTop))}px`;
}

window.addEventListener('resize', () => windows.forEach(keepInDesktop));

openWindow('about');
