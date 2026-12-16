// Kleine hulpjes in de browser. Er staat geen inline JavaScript in de pagina's (veiliger, zie Content-Security-Policy).

// Vraag om bevestiging voordat iets verwijderd wordt.
document.querySelectorAll('form[data-bevestig]').forEach((form) => {
  form.addEventListener('submit', (e) => {
    if (!window.confirm(form.dataset.bevestig)) e.preventDefault();
  });
});

// Tekenteller bij een nieuwe update.
document.querySelectorAll('textarea[data-teller]').forEach((veld) => {
  const teller = veld.parentElement.querySelector('.teller');
  const zet = () => { teller.textContent = `${veld.value.length} / ${veld.maxLength} tekens`; };
  veld.addEventListener('input', zet);
  zet();
});
