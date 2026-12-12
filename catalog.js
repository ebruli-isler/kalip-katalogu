const query = document.querySelector('#query');
const category = document.querySelector('#category');
const sortSelect = document.querySelector('#sort');
const chips = document.querySelector('#chips');
const products = document.querySelector('#products');
const results = document.querySelector('#results');
const totalBadge = document.querySelector('#total-badge');
const modal = document.querySelector('#detail');
const detailImage = document.querySelector('#detail-image');
const detailName = document.querySelector('#detail-name');
const detailCategory = document.querySelector('#detail-category');
const detailPrices = document.querySelector('#detail-prices');
const detailDescription = document.querySelector('#detail-description');
const detailEdit = document.querySelector('#detail-edit');
const thumbnails = document.querySelector('#thumbnails');

const fold = value => String(value ?? '').toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
const gallery = item => item.images?.length ? item.images : [item.image].filter(Boolean);
const nameOf = item => item.name;
const lines = value => (value || '').split('\n').map(line => line.trim()).filter(Boolean);
const IG_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const igKey = id => {
  if (!id || id.length > 15) return 'z';
  return [...id].map(ch => String(Math.max(0, IG_ALPHA.indexOf(ch))).padStart(2, '0')).join('');
};
const minPrice = item => {
  const vals = [];
  for (const line of lines(item.price)) {
    const cleaned = line
      .replace(/\b\d+(?:[.,]\d+)?\s*(?:cm|mm|x\d+|lu|lı|li|adet)\b/gi, ' ')
      .replace(/(?<=\d)\.(?=\d{3}\b)/g, '');
    const matches = cleaned.match(/\d{2,6}/g);
    if (matches) {
      for (const m of matches) vals.push(Number(m));
    }
  }
  return vals.length ? Math.min(...vals) : Number.POSITIVE_INFINITY;
};
const prices = item => lines(item.price).map(line => line.replace(/\s*(?:tl|₺)$/i, ' TL'));
const text = (tag, value, className) => {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
};

let activePhotos = [];
let activePhotoIndex = 0;

function selectPhoto(index) {
  if (!activePhotos.length) return;
  activePhotoIndex = (index + activePhotos.length) % activePhotos.length;
  detailImage.src = activePhotos[activePhotoIndex] + "?v=4";
  for (const [idx, btn] of [...thumbnails.children].entries()) {
    btn.setAttribute('aria-pressed', String(idx === activePhotoIndex));
  }
}

function showProduct(item) {
  const photos = gallery(item);
  const name = nameOf(item);
  activePhotos = photos;
  activePhotoIndex = 0;
  detailName.textContent = name;
  detailCategory.textContent = item.category || '';
  detailCategory.hidden = !item.category;
  detailPrices.replaceChildren(...prices(item).map(line => text('p', line)));
  detailPrices.hidden = !detailPrices.children.length;
  detailDescription.textContent = lines(item.description).filter(line => fold(line) !== fold(name)).join('\n');
  detailDescription.hidden = !detailDescription.textContent;
  detailImage.hidden = !photos.length;
  detailImage.alt = name;
  if (photos.length) detailImage.src = photos[0] + "?v=4";
  thumbnails.replaceChildren();
  if (photos.length > 1) {
    for (const [index, src] of photos.entries()) {
      const button = document.createElement('button');
      const thumb = document.createElement('img');
      button.type = 'button';
      button.setAttribute('aria-label', 'Fotoğraf ' + (index + 1));
      button.setAttribute('aria-pressed', String(index === 0));
      thumb.alt = '';
      thumb.src = src + "?v=4";
      button.append(thumb);
      button.addEventListener('click', () => selectPhoto(index));
      thumbnails.append(button);
    }
  }
  if (detailEdit) {
    const inPanel = location.pathname.startsWith('/onizleme');
    detailEdit.hidden = !inPanel;
    if (inPanel) {
      detailEdit.href = '/urun/' + encodeURIComponent(item.id);
    }
  }
  modal.showModal();
}

document.querySelector('#close').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => {
  if (event.target === modal) modal.close();
});
modal.addEventListener('keydown', event => {
  if (activePhotos.length > 1 && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
    event.preventDefault();
    selectPhoto(activePhotoIndex + (event.key === 'ArrowRight' ? 1 : -1));
  }
});

function card(item) {
  const article = document.createElement('article');
  const button = document.createElement('button');
  const photos = gallery(item);
  const photo = photos[0];
  const name = nameOf(item);
  button.type = 'button';
  button.className = 'product';
  button.addEventListener('click', () => showProduct(item));
  if (photo) {
    const media = document.createElement('span');
    media.className = 'product-media';
    const image = document.createElement('img');
    image.className = 'product-photo';
    image.src = photo + "?v=4";
    image.loading = 'lazy';
    image.alt = '';
    media.append(image);
    if (photos.length > 1) {
      media.append(text('span', photos.length + ' fotoğraf', 'photo-count'));
    }
    button.append(media);
  }
  const copy = document.createElement('span');
  copy.className = 'product-copy';
  if (item.category) copy.append(text('span', item.category, 'category'));
  copy.append(text('span', name, 'product-name'));
  const values = prices(item);
  if (values.length) copy.append(text('span', values.join(' · '), 'price'));
  button.append(copy);
  article.append(button);
  return article;
}

function syncChips() {
  for (const chip of chips.children) {
    chip.setAttribute('aria-pressed', String(chip.dataset.value === category.value));
  }
}

function render(rows) {
  const term = fold(query.value.trim());
  let filtered = rows.filter(item => (!category.value || item.category === category.value)
    && fold([nameOf(item), item.description, item.category, item.tag].join(' ')).includes(term));
  if (sortSelect?.value === 'newest') {
    filtered = [...filtered].sort((a, b) => igKey(b.id).localeCompare(igKey(a.id)));
  } else if (sortSelect?.value === 'price-asc') {
    filtered = [...filtered].sort((a, b) => minPrice(a) - minPrice(b));
  }
  if (filtered.length) {
    products.replaceChildren(...filtered.map(card));
    results.textContent = filtered.length + ' ürün listeleniyor';
  } else {
    const empty = text('p', 'Aradığınız kriterlere uygun kalıp bulunamadı.', 'empty-state');
    products.replaceChildren(empty);
    results.textContent = '0 ürün';
  }
  syncChips();
}

fetch('products.json', { cache: 'no-cache' }).then(response => {
  if (!response.ok) throw Error(response.status);
  return response.json();
}).then(rows => {
  if (totalBadge) totalBadge.textContent = rows.length + ' Kalıp Çeşidi';
  const counts = new Map();
  for (const item of rows) {
    if (item.category) counts.set(item.category, (counts.get(item.category) || 0) + 1);
  }
  const sorted = [...counts.keys()].sort((a, b) => a.localeCompare(b, 'tr'));
  for (const value of sorted) {
    category.add(new Option(value + ' (' + counts.get(value) + ')', value));
  }
  const addChip = (label, value) => {
    const btn = text('button', label, 'chip');
    btn.type = 'button';
    btn.dataset.value = value;
    btn.setAttribute('aria-pressed', String(value === category.value));
    btn.addEventListener('click', () => {
      category.value = value;
      render(rows);
    });
    chips.append(btn);
  };
  addChip('Tümü (' + rows.length + ')', '');
  for (const value of sorted) addChip(value + ' (' + counts.get(value) + ')', value);

  query.addEventListener('input', () => render(rows));
  category.addEventListener('change', () => render(rows));
  sortSelect?.addEventListener('change', () => render(rows));
  render(rows);
}).catch(() => {
  results.textContent = 'Katalog yüklenemedi. Sayfayı yenileyip tekrar dene.';
});

const toTop = document.querySelector('#to-top');
if (toTop) {
  window.addEventListener('scroll', () => {
    toTop.hidden = window.scrollY < 420;
  }, { passive: true });
  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}
