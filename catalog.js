const query = document.querySelector('#query');
const category = document.querySelector('#category');
const products = document.querySelector('#products');
const results = document.querySelector('#results');
const modal = document.querySelector('#detail');
const detailImage = document.querySelector('#detail-image');
const detailName = document.querySelector('#detail-name');
const detailCategory = document.querySelector('#detail-category');
const detailPrices = document.querySelector('#detail-prices');
const detailDescription = document.querySelector('#detail-description');
const thumbnails = document.querySelector('#thumbnails');

const fold = value => String(value ?? '').toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
const gallery = item => item.images?.length ? item.images : [item.image].filter(Boolean);
const nameOf = item => item.name;
const lines = value => (value || '').split('\n').map(line => line.trim()).filter(Boolean);
const prices = item => lines(item.price).map(line => line.replace(/\s*(?:tl|₺)$/i, ' TL'));
const text = (tag, value, className) => {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
};

function showProduct(item) {
  const photos = gallery(item);
  const name = nameOf(item);
  detailName.textContent = name;
  detailCategory.textContent = item.category || '';
  detailPrices.replaceChildren(...prices(item).map(line => text('p', line)));
  detailDescription.textContent = lines(item.description).filter(line => fold(line) !== fold(name)).join('\n');
  detailDescription.hidden = !detailDescription.textContent;
  detailImage.hidden = !photos.length;
  detailImage.alt = name;
  if (photos.length) detailImage.src = photos[0];
  thumbnails.replaceChildren();
  if (photos.length > 1) {
    for (const [index, src] of photos.entries()) {
      const button = document.createElement('button');
      const thumb = document.createElement('img');
      button.type = 'button';
      button.setAttribute('aria-label', 'Fotoğraf ' + (index + 1));
      button.setAttribute('aria-pressed', String(index === 0));
      thumb.alt = '';
      thumb.src = src;
      button.append(thumb);
      button.addEventListener('click', () => {
        detailImage.src = src;
        for (const other of thumbnails.children) other.setAttribute('aria-pressed', String(other === button));
      });
      thumbnails.append(button);
    }
  }
  modal.showModal();
}

document.querySelector('#close').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => {
  if (event.target === modal) modal.close();
});

function card(item) {
  const article = document.createElement('article');
  const button = document.createElement('button');
  const photo = gallery(item)[0];
  const name = nameOf(item);
  button.type = 'button';
  button.className = 'product';
  button.addEventListener('click', () => showProduct(item));
  if (photo) {
    const image = document.createElement('img');
    image.className = 'product-photo';
    image.src = photo;
    image.loading = 'lazy';
    image.alt = '';
    button.append(image);
  }
  const copy = document.createElement('span');
  copy.className = 'product-copy';
  if (item.category) copy.append(text('span', item.category, 'category'));
  copy.append(text('span', name, 'product-name'));
  const values = prices(item);
  if (values.length) copy.append(text('span', values.length === 1 ? values[0] : 'Seçenekli fiyat', 'price'));
  button.append(copy);
  article.append(button);
  return article;
}

function render(rows) {
  const term = fold(query.value.trim());
  const filtered = rows.filter(item => (!category.value || item.category === category.value)
    && fold([nameOf(item), item.description, item.category, item.tag].join(' ')).includes(term));
  products.replaceChildren(...filtered.map(card));
  results.textContent = filtered.length ? filtered.length + ' ürün' : 'Ürün bulunamadı.';
}

fetch('products.json', { cache: 'no-cache' }).then(response => {
  if (!response.ok) throw Error(response.status);
  return response.json();
}).then(rows => {
  for (const value of [...new Set(rows.map(item => item.category).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'tr'))) {
    category.add(new Option(value, value));
  }
  query.addEventListener('input', () => render(rows));
  category.addEventListener('change', () => render(rows));
  render(rows);
}).catch(() => {
  results.textContent = 'Katalog yüklenemedi. Sayfayı yenileyip tekrar dene.';
});

