// components/SEOText.jsx
import SEO from "./SEO";
import SEOLinks from "./SEOLinks";
import { STATIC_PAGES } from "../seo/config";

function SEOText() {
  return (
    <>
      <SEO
        title={STATIC_PAGES['/'].title}
        description={STATIC_PAGES['/'].description}
        path="/"
      />

      <SEOLinks />

      <div className="seo-text-section">
        <div className="seo-container">
          <h2 className="seo-title">Робота в Чехії для українців — швидкий пошук без посередників</h2>

          <p>
            <strong>Robota-CZ</strong> — це сучасна платформа для пошуку роботи
            в Чехії, створена спеціально для українців. Ми допомагаємо знайти
            роботу в<strong> Празі, Брно, Остраві, Пльзені</strong> та інших
            містах Чехії. Наші вакансії — це прямі роботодавці, які готові взяти
            на роботу українців.
          </p>

          <h2>Чому варто шукати роботу через Robota-CZ?</h2>
          <ul>
            <li>
              ✅ <strong>Прямий контакт з роботодавцем</strong> — без
              посередників і агентств
            </li>
            <li>
              ✅ <strong>Безкоштовне розміщення вакансій та резюме</strong>
            </li>
            <li>
              ✅ <strong>Фільтри за містом, зарплатою, типом контракту</strong>{" "}
              — HPP, DPČ, DPP
            </li>
            <li>
              ✅ <strong>Допомога з житлом</strong> — багато роботодавців
              надають житло
            </li>
            <li>
              ✅ <strong>Медичне страхування та аванси</strong> — вибирайте
              найкращі умови
            </li>
          </ul>

          <h2>Найпопулярніші вакансії в Чехії:</h2>
          <p>
            Складські працівники, водії, кухарі, прибиральники, оператори на
            завод, будівельники, адміністратори, IT-спеціалісти — у нас є робота
            для всіх!
          </p>

          <h2>Як швидко знайти роботу в Чехії?</h2>
          <p>
            <strong>1.</strong> Зареєструйтесь на сайті (займе 1 хвилину)
            <br />
            <strong>2.</strong> Заповніть профіль — додайте досвід, навички,
            контакти
            <br />
            <strong>3.</strong> Відгукуйтесь на вакансії, які вам підходять
            <br />
            <strong>4.</strong> Роботодавець зв'яжеться з вами протягом доби
            <br />
            <strong>5.</strong> Виходьте на роботу!
          </p>

          <h2>Типи контрактів у Чехії:</h2>
          <ul>
            <li>
              <strong>HPP (Hlavní pracovní poměr)</strong> — повна офіційна
              робота з відпусткою та лікарняними
            </li>
            <li>
              <strong>DPČ (Dohoda o pracovní činnosti)</strong> — робота через
              агентуру, до 20 годин на тиждень
            </li>
            <li>
              <strong>DPP (Dohoda o provedení práce)</strong> — підробіток, до
              300 годин на рік
            </li>
          </ul>

          <p className="seo-footer-text">
            <strong>Robota-CZ</strong> — ваш надійний помічник у пошуку роботи в
            Чехії. Приєднуйтесь!
          </p>
        </div>
      </div>
    </>
  );
}

export default SEOText;
