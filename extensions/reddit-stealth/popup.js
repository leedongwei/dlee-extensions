/* global parseUsernames */

const field = document.getElementById('names');
const statusText = document.getElementById('status');

chrome.storage.local.get({ names: [] }).then(({ names }) => {
  field.value = names.join('\n');
});

field.addEventListener('input', () => {
  statusText.textContent = '';
});

document.getElementById('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const { names, invalid } = parseUsernames(field.value);
  if (invalid.length) {
    statusText.textContent = `Not a username: ${invalid[0]}`;
    return;
  }
  await chrome.storage.local.set({ names });
  field.value = names.join('\n');
  statusText.textContent = 'Saved';
});
