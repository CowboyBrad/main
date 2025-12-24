const uploadInput = document.querySelector('#document-upload');
const uploadButton = document.querySelector('#upload-button');
const uploadList = document.querySelector('#upload-list');
const emptyState = document.querySelector('#upload-empty');

const storageKey = 'eduvault-docs';

const loadDocuments = () => {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Unable to load documents', error);
    return [];
  }
};

const saveDocuments = (documents) => {
  localStorage.setItem(storageKey, JSON.stringify(documents));
};

const createListItem = (doc) => {
  const item = document.createElement('li');
  item.className = 'upload-item';

  const info = document.createElement('div');
  info.className = 'upload-item__info';

  const name = document.createElement('span');
  name.className = 'upload-item__name';
  name.textContent = doc.name;

  const meta = document.createElement('span');
  meta.className = 'upload-item__meta';
  meta.textContent = `${doc.type || 'Document'} • ${doc.size}`;

  info.append(name, meta);

  const link = document.createElement('a');
  link.className = 'upload-item__link';
  link.href = doc.url;
  link.download = doc.name;
  link.textContent = 'Download';

  item.append(info, link);
  return item;
};

const formatBytes = (bytes) => {
  if (!bytes) return '0 KB';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), sizes.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(value < 10 ? 1 : 0)} ${sizes[i]}`;
};

const renderDocuments = (documents) => {
  uploadList.innerHTML = '';
  if (!documents.length) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  documents.forEach((doc) => {
    uploadList.append(createListItem(doc));
  });
};

const appendDocuments = (files) => {
  const documents = loadDocuments();
  const fileArray = Array.from(files);

  fileArray.forEach((file) => {
    const doc = {
      name: file.name,
      type: file.type || 'Document',
      size: formatBytes(file.size),
      url: URL.createObjectURL(file),
    };
    documents.unshift(doc);
  });

  saveDocuments(documents);
  renderDocuments(documents);
};

const handleUpload = () => {
  if (!uploadInput.files.length) {
    uploadInput.focus();
    return;
  }
  appendDocuments(uploadInput.files);
  uploadInput.value = '';
};

if (uploadButton) {
  uploadButton.addEventListener('click', handleUpload);
}

const initialDocs = loadDocuments();
renderDocuments(initialDocs);
