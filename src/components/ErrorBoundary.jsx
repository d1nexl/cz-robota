import { Component } from 'react';
import logo from '../img/logo3.webp';

// Якщо в коді сторінки сталась помилка, без цього людина бачила б порожній білий екран
class ErrorBoundary extends Component {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  componentDidCatch(error) {
    console.error('Page crashed:', error);
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="grid min-h-screen place-items-center bg-[#F2FAF7] px-5 text-center text-ink">
        <div className="grid max-w-[440px] justify-items-center">
          <img src={logo} alt="" className="h-20 w-auto" />
          <h1 className="mt-6 text-[28px] font-bold leading-tight tracking-[-0.02em]">Щось пішло не так</h1>
          <p className="mb-6 mt-2 text-[17px] leading-relaxed text-[#48655C]">
            Сторінка не відкрилась через помилку на сайті. Оновіть її, а якщо не допоможе, перейдіть на головну.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="brand-gradient min-h-[56px] w-full rounded-[20px] px-7 text-[17px] font-semibold text-white"
          >
            Оновити сторінку
          </button>
          <a href="/" className="mt-3 grid min-h-12 place-items-center px-5 font-semibold text-emerald-700">
            На головну
          </a>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
