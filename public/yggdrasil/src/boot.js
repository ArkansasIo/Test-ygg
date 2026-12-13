const bootScreen = document.getElementById('bootloader');
const bootMessage = document.getElementById('boot-message');
const retry = document.getElementById('boot-retry');

retry.addEventListener('click', () => window.location.reload());
setTimeout(() => {
  if (bootScreen.hidden) return;
  bootMessage.textContent = 'Startup is taking longer than expected.';
  retry.hidden = false;
}, 6500);
