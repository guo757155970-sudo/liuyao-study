function caseFigure(section, index) {
  const figure = document.createElement('figure');
  figure.className = 'case-figure';
  const caption = document.createElement('figcaption');
  caption.textContent = '原卷卦图';
  figure.append(caption);
  const pieces = caseLocations[section]?.[index] || [];
  for (const part of pieces) {
    const crop = document.createElement('div');
    crop.className = 'case-crop';
    const fraction = part.bottom - part.top;
    crop.style.aspectRatio = String(1 / (fraction * 841.9 / 595.3));
    const img = document.createElement('img');
    img.src = 'pages/quiz/page-' + String(part.page).padStart(3,'0') + '.jpg';
    img.alt = '原卷第' + part.page + '页卦图';
    img.loading = 'lazy';
    img.style.top = (-part.top / fraction * 100) + '%';
    crop.append(img);
    figure.append(crop);
  }
  return figure;
}
