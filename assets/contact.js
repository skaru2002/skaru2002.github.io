const mail = document.querySelector('[data-mail]');
if (mail) {
  mail.addEventListener('click', () => {
    const address = ['2002uraks', 'moc.revan'].map(part => [...part].reverse().join('')).join(String.fromCharCode(64));
    const link = document.createElement('a');
    link.href = ['mailto', address].join(':');
    link.textContent = address;
    mail.replaceWith(link);
    link.focus();
  });
}
