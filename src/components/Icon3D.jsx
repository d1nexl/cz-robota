const files = import.meta.glob('../img/icons/*.webp', { eager: true, import: 'default' });

// Об'ємна іконка з Blender (design/icons_3d.py). Завжди поруч із підписом, тому alt порожній
function Icon3D({ name, className = '' }) {
  return (
    <img
      src={files[`../img/icons/${name}.webp`]}
      alt=""
      width="144"
      height="144"
      draggable="false"
      decoding="async"
      className={`icon-3d ${className}`}
    />
  );
}

export default Icon3D;
