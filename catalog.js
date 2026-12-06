const query = document.querySelector('#query');
const category = document.querySelector('#category');
const products = document.querySelector('#products');
const status = document.querySelector('#status');
const lower = text => text.toLocaleLowerCase('tr');
function render(rows) {
  const term = lower(query.value.trim());
  const filtered = rows.filter(p => (!category.value || p.category === category.value)
    && lower([p.name,p.description,p.category,p.tag].join(' ')).includes(term));
  products.replaceChildren(...filtered.map(product => {
    const card = document.createElement('article');
    const photos = product.images?.length ? product.images : (product.image ? [product.image] : []);
    if (photos.length) {
      const img = document.createElement('img');
      img.src = photos[0];
      img.alt = product.name;
      img.loading = 'lazy';
      card.append(img);
      if (photos.length > 1) {
        const gallery = document.createElement('div');
        gallery.className = 'gallery';
        photos.forEach((photo, index) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = String(index + 1);
          button.setAttribute('aria-label', 'Fotoğraf ' + (index + 1));
          button.addEventListener('click', () => { img.src = photo; });
          gallery.append(button);
        });
        card.append(gallery);
      }
    }
    const name = document.createElement('h2');
    name.textContent = product.name;
    const detail = document.createElement('p');
    detail.textContent = [product.price,product.description].filter(Boolean).join('\n');
    card.append(name,detail);
    return card;
  }));
  status.textContent = filtered.length ? '' : 'Ürün bulunamadı.';
}
fetch('products.json').then(response => {
  if (!response.ok) throw Error(response.status);
  return response.json();
}).then(rows => {
  for (const value of [...new Set(rows.map(p => p.category).filter(Boolean))].sort()) category.add(new Option(value,value));
  query.addEventListener('input', () => render(rows));
  category.addEventListener('change', () => render(rows));
  render(rows);
}).catch(() => {status.textContent = 'Katalog yüklenemedi.';});

