const mail = document.querySelector('[data-mail], [data-feedback]');
if (mail) {
  mail.hidden = false;
  mail.addEventListener('click', () => {
    const address = ['2002uraks', 'moc.revan'].map(part => [...part].reverse().join('')).join(String.fromCharCode(64));
    const link = document.createElement('a');
    link.href = ['mailto', address].join(':');
    link.textContent = address;
    mail.replaceWith(link);
    if (mail.hasAttribute('data-feedback')) {
      const title = document.querySelector('article.copy h1').textContent.trim();
      link.href += '?subject=' + encodeURIComponent('[글 의견] ' + title);
      link.before('메일 앱이 열리지 않으면 이 주소로 의견을 보내 주세요. ');
      link.click();
    }
    link.focus();
  });
}
