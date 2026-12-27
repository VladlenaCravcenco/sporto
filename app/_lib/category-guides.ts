export interface CategoryGuide { name: string; summary: string; heading: string; points: Array<{ title: string; text: string }> }
type Translation = Record<'ro' | 'ru', CategoryGuide>;
const guides: Record<string, Translation> = {
  'aparate-cardio/banda-alergat': {
    ru: { name: 'Беговые дорожки', summary: 'Беговые дорожки для дома и фитнес-зала в Молдове. Сравните размеры полотна, допустимую нагрузку, скорость и наклон, чтобы подобрать модель под свои тренировки.', heading: 'Как выбрать беговую дорожку', points: [
      {"title": "Полотно", "text": "Для беговой дорожки сравните длину и ширину полотна под свой шаг."},
      {"title": "Нагрузка", "text": "Проверьте вес пользователя, скорость и наклон."},
      {"title": "Габариты", "text": "Для дома уточните размеры в рабочем и сложенном виде."},
    ] },
    ro: { name: 'Benzi de alergat', summary: 'Benzi de alergat pentru acasă și săli de fitness în Moldova. Comparați suprafața de alergare, greutatea admisă, viteza și înclinarea pentru a alege modelul potrivit antrenamentelor dvs.', heading: 'Cum alegeți o bandă de alergat', points: [
      {"title": "Suprafață", "text": "La banda de alergat, comparați lungimea și lățimea suprafeței cu pasul dvs."},
      {"title": "Sarcină", "text": "Verificați greutatea admisă, viteza și înclinarea."},
      {"title": "Dimensiuni", "text": "Pentru acasă, verificați dimensiunile în utilizare și după pliere."},
    ] },
  },
  'aparate-cardio': {
    ru: { name: 'Кардиотренажёры', summary: 'Кардиотренажёры для домашних тренировок и фитнес-залов: беговые дорожки, велотренажёры, эллиптические и гребные тренажёры. Сравните назначение, нагрузку и габариты моделей.', heading: 'Как подобрать кардиотренажёр', points: [
      {"title": "Тренировка", "text": "Дорожка, велотренажёр или эллиптический тренажёр — выберите удобный формат занятий."},
      {"title": "Нагрузка", "text": "Сравните допустимый вес и регулировки кардиотренажёра."},
      {"title": "Для дома или зала", "text": "Уточните габариты и допустимую интенсивность использования."},
    ] },
    ro: { name: 'Aparate cardio', summary: 'Aparate cardio pentru antrenamente acasă și în săli de fitness: benzi de alergat, biciclete fitness, eliptice și aparate de vâslit. Comparați destinația, greutatea admisă și dimensiunile modelelor.', heading: 'Cum alegeți un aparat cardio', points: [
      {"title": "Antrenament", "text": "Bandă de alergat, bicicletă fitness sau aparat eliptic: alegeți mișcarea preferată."},
      {"title": "Sarcină", "text": "Comparați greutatea admisă și reglajele aparatului cardio."},
      {"title": "Acasă sau la sală", "text": "Verificați dimensiunile și intensitatea de utilizare permisă."},
    ] },
  },
  'aparate-forta': {
    ru: { name: 'Силовые тренажёры и оборудование', summary: 'Силовое оборудование для дома и спортивных залов. Подбирайте тренажёры по упражнениям, системе нагрузки, регулировкам и доступному пространству.', heading: 'Что учитывать при выборе силового оборудования', points: [
      {"title": "Упражнения", "text": "Выбирайте силовой тренажёр под нужные движения и группы мышц."},
      {"title": "Вес", "text": "Сравните рабочую нагрузку, регулировки и совместимость с дисками."},
      {"title": "Установка", "text": "Проверьте габариты, комплектацию и необходимость крепления."},
    ] },
    ro: { name: 'Aparate și echipamente de forță', summary: 'Echipamente de forță pentru acasă și săli de sport. Alegeți aparatele după exerciții, sistemul de încărcare, reglaje și spațiul disponibil.', heading: 'Ce contează la alegerea echipamentelor de forță', points: [
      {"title": "Exerciții", "text": "Alegeți aparatul de forță după mișcări și grupele musculare vizate."},
      {"title": "Greutăți", "text": "Comparați sarcina, reglajele și compatibilitatea cu discurile."},
      {"title": "Instalare", "text": "Verificați dimensiunile, conținutul setului și cerințele de fixare."},
    ] },
  },
  greutati: {
    ru: { name: 'Гантели, гири, штанги и диски', summary: 'Свободные веса для силовых тренировок: гантели, гири, грифы и диски. Сравните вес, размеры, покрытие и совместимость оборудования перед заказом.', heading: 'Как выбрать свободные веса', points: [
      {"title": "Рабочий вес", "text": "Подбирайте гантели и гири с удобным шагом увеличения нагрузки."},
      {"title": "Совместимость", "text": "Для штанги проверьте посадочный диаметр грифа и дисков."},
      {"title": "Покрытие", "text": "Сравните хват, материал покрытия и размеры снаряда."},
    ] },
    ro: { name: 'Gantere, kettlebell, bare și discuri', summary: 'Greutăți libere pentru antrenamente de forță: gantere, kettlebell, bare și discuri. Comparați greutatea, dimensiunile, învelișul și compatibilitatea înainte de comandă.', heading: 'Cum alegeți greutățile libere', points: [
      {"title": "Greutate", "text": "Alegeți gantere și kettlebell cu un pas potrivit de creștere a sarcinii."},
      {"title": "Compatibilitate", "text": "La haltere, verificați diametrul barei și al discurilor."},
      {"title": "Înveliș", "text": "Comparați priza, materialul învelișului și dimensiunile."},
    ] },
  },
  'fitness-yoga': {
    ru: { name: 'Оборудование для фитнеса, йоги и пилатеса', summary: 'Коврики, эспандеры, фитболы и аксессуары для фитнеса, йоги и пилатеса. Выбирайте оборудование по виду занятий, размерам и необходимому сопротивлению.', heading: 'Что выбрать для ваших занятий', points: [
      {"title": "Вид занятий", "text": "Для фитнеса, йоги и пилатеса подбирайте инвентарь под упражнения."},
      {"title": "Размер", "text": "Сравните размеры коврика, фитбола или длину эспандера."},
      {"title": "Материал", "text": "Проверьте сцепление, сопротивление и рекомендации по уходу."},
    ] },
    ro: { name: 'Echipamente pentru fitness, yoga și pilates', summary: 'Saltele, benzi elastice, mingi de gimnastică și accesorii pentru fitness, yoga și pilates. Alegeți echipamentul după tipul exercițiilor, dimensiuni și rezistența necesară.', heading: 'Ce alegeți pentru antrenamentele dvs.', points: [
      {"title": "Exerciții", "text": "Alegeți accesoriile pentru fitness, yoga și pilates după antrenament."},
      {"title": "Dimensiuni", "text": "Comparați dimensiunile saltelei, mingii sau lungimea benzii elastice."},
      {"title": "Material", "text": "Verificați aderența, rezistența și recomandările de întreținere."},
    ] },
  },
  "sporturi-colective/polo-apa": {
    ru: {"name": "Мячи для водного поло", "summary": "Мячи для водного поло Mikasa в Молдове: сравните детские, женские и мужские модели.", "heading": "Как выбрать: Мячи для водного поло", "points": [{"title": "Размер", "text": "Сравните детские, женские и мужские мячи для водного поло."}, {"title": "Покрытие", "text": "Уточните материал и особенности сцепления мяча с мокрой рукой."}, {"title": "Модель", "text": "У мячей Mikasa проверьте артикул и назначение в карточке."}]},
    ro: {"name": "Mingi de polo pe apă", "summary": "Mingi de polo pe apă Mikasa în Moldova: comparați modelele pentru copii, femei și bărbați.", "heading": "Cum alegeți: Mingi de polo pe apă", "points": [{"title": "Mărime", "text": "Comparați mingile de polo pe apă pentru copii, femei și bărbați."}, {"title": "Suprafață", "text": "Verificați materialul și aderența mingii în mâna udă."}, {"title": "Model", "text": "La mingile Mikasa, verificați codul și destinația din fișa produsului."}]},
  },
  "aparate-cardio/aparat-eliptic": {
    ru: {"name": "Эллиптические тренажёры", "summary": "Эллиптические тренажёры в Молдове: сравните длину шага, нагрузку и габариты моделей.", "heading": "Как выбрать: Эллиптические тренажёры", "points": [{"title": "Длина шага", "text": "Подбирайте эллиптический тренажёр с удобной длиной шага."}, {"title": "Сопротивление", "text": "Сравните систему нагрузки и доступные регулировки."}, {"title": "Размеры", "text": "Проверьте вес пользователя и место для установки."}]},
    ro: {"name": "Aparate eliptice", "summary": "Aparate eliptice în Moldova: comparați lungimea pasului, rezistența și dimensiunile modelelor.", "heading": "Cum alegeți: Aparate eliptice", "points": [{"title": "Pas", "text": "Alegeți un aparat eliptic cu lungimea pasului confortabilă."}, {"title": "Rezistență", "text": "Comparați sistemul de rezistență și reglajele disponibile."}, {"title": "Dimensiuni", "text": "Verificați greutatea admisă și spațiul de instalare."}]},
  },
  "greutati/gantere": {
    ru: {"name": "Гантели", "summary": "Гантели в Молдове: сравните вес, форму, покрытие и количество в комплекте.", "heading": "Как выбрать: Гантели", "points": [{"title": "Вес", "text": "Выбирайте вес гантелей под упражнения и уровень подготовки."}, {"title": "Форма и хват", "text": "Сравните рукоятку, покрытие и форму гантели."}, {"title": "Комплект", "text": "Проверьте цену за одну гантель или за пару."}]},
    ro: {"name": "Gantere", "summary": "Gantere în Moldova: comparați greutatea, forma, învelișul și numărul de bucăți din set.", "heading": "Cum alegeți: Gantere", "points": [{"title": "Greutate", "text": "Alegeți greutatea ganterelor după exerciții și nivelul de pregătire."}, {"title": "Formă și priză", "text": "Comparați mânerul, învelișul și forma ganterei."}, {"title": "Set", "text": "Verificați dacă prețul este pentru o ganteră sau pentru o pereche."}]},
  },
  "fitness-yoga/saltele": {
    ru: {"name": "Коврики для фитнеса и йоги", "summary": "Коврики для фитнеса и йоги в Молдове: сравните толщину, размеры и материал.", "heading": "Как выбрать: Коврики для фитнеса и йоги", "points": [{"title": "Толщина", "text": "Для коврика сравните амортизацию и устойчивость под ваши упражнения."}, {"title": "Размер", "text": "Проверьте длину и ширину коврика для фитнеса или йоги."}, {"title": "Материал", "text": "Уточните сцепление с полом, способ очистки и хранения."}]},
    ro: {"name": "Saltele fitness și yoga", "summary": "Saltele fitness și yoga în Moldova: comparați grosimea, dimensiunile și materialul.", "heading": "Cum alegeți: Saltele fitness și yoga", "points": [{"title": "Grosime", "text": "Comparați amortizarea și stabilitatea saltelei pentru exercițiile dvs."}, {"title": "Dimensiuni", "text": "Verificați lungimea și lățimea saltelei de fitness sau yoga."}, {"title": "Material", "text": "Verificați aderența la podea, curățarea și depozitarea."}]},
  },
};
export function getCategoryGuide(category: string | undefined, subcategory: string | undefined, language: 'ro' | 'ru', subcategoryName?: string) {
  if (!category) return null;
  const specific = guides[subcategory ? `${category}/${subcategory}` : category]?.[language];
  if (specific) return specific;
  if (!subcategory || !subcategoryName) return null;
  const ru = language === 'ru';
  return {
    name: subcategoryName,
    summary: ru ? `${subcategoryName} в Молдове: сравните назначение, характеристики и комплектацию товаров перед заказом.` : `${subcategoryName} în Moldova: comparați destinația, caracteristicile și conținutul setului înainte de comandă.`,
    heading: ru ? `Как выбрать: ${subcategoryName}` : `Cum alegeți: ${subcategoryName}`,
    points: ru ? [
      { title: 'Назначение', text: 'Сравните модели по виду занятий и уровню подготовки.' },
      { title: 'Характеристики', text: 'Проверьте размеры, материалы и комплектацию в карточке товара.' },
      { title: 'Наличие', text: 'Сверьте цену, наличие и условия заказа выбранной модели.' },
    ] : [
      { title: 'Destinație', text: 'Comparați modelele după activitate și nivelul de pregătire.' },
      { title: 'Caracteristici', text: 'Verificați dimensiunile, materialele și conținutul setului în fișa produsului.' },
      { title: 'Disponibilitate', text: 'Verificați prețul, stocul și condițiile de comandă pentru modelul ales.' },
    ],
  };
}
