const filters = document.querySelectorAll('[data-filter]');
if (filters.length) {
  filters[0].parentElement.hidden = false;
  for (const button of filters) {
    button.addEventListener('click', () => {
      for (const item of filters) item.setAttribute('aria-pressed', String(item === button));
      for (const card of document.querySelectorAll('[data-theme]')) {
        card.hidden = button.dataset.filter !== 'all' && card.dataset.theme !== button.dataset.filter;
      }
    });
  }
}
const search = document.querySelector('input[type="search"]');
if (search) {
  search.parentElement.hidden = false;
  const entries = document.querySelectorAll('.entry');
  search.addEventListener('input', () => {
    const term = search.value.trim().toLocaleLowerCase();
    let count = 0;
    for (const article of entries) {
      article.hidden = !article.textContent.toLocaleLowerCase().includes(term);
      if (!article.hidden) count++;
    }
    document.querySelector('.result').textContent = term ? (count ? count + '개 글' : '일치하는 글이 없습니다.') : '';
  });
}
