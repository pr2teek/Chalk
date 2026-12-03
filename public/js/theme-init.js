// Applied synchronously in <head> before CSS paints to prevent a white flash.
(function () {
  try {
    const saved = localStorage.getItem('color-scheme');
    if (saved === 'dark' || saved === 'light') {
      document.documentElement.dataset.colorScheme = saved;
    }
  } catch {
    // Ignore storage access errors (e.g. private browsing restrictions).
  }
})();
