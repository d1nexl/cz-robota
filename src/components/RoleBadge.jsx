import Icon3D from './Icon3D';

const ROLES = {
  employer: { icon: 'work', label: 'Роботодавець' },
  worker: { icon: 'budivn', label: 'Шукає роботу' },
  team: { icon: 'crown', label: 'Команда Robota-CZ' },
  verified: { icon: 'shield', label: 'Перевірений роботодавець' },
};

// Бейдж з 3D-іконкою, яка трохи виходить за край плашки
function RoleBadge({ role, className = '' }) {
  const { icon, label } = ROLES[role];
  return (
    <span className={`role-badge role-badge--${role} group ${className}`}>
      <Icon3D name={icon} className="-my-2 -ml-1 h-[46px] w-[46px]" />
      {label}
    </span>
  );
}

export default RoleBadge;
