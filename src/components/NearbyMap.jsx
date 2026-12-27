import { useMemo } from 'react';
import { MAP, distanceKm, fromMap, kmOnMap, mapDots, toMap } from '../utils/nearby';

const LABELS = ['Praha', 'Brno', 'Ostrava', 'Plzeň'];
// За стільки мілісекунд хвиля проходить один кілометр
const WAVE = 3;

// Чехія з крапок. Від вибраного міста розходиться хвиля й підсвічує все, що поруч
function NearbyMap({ places, spots, near, onPick }) {
  const dots = useMemo(() => (places ? mapDots().map((dot) => ({ ...dot, ...fromMap(dot) })) : []), [places]);
  const labels = useMemo(
    () => (places || []).slice(0, 4).filter(({ name }) => LABELS.includes(name)),
    [places],
  );
  const center = near && toMap(near);

  const glow = (point) => {
    if (!near) return {};
    const distance = distanceKm(point, near);
    return {
      'data-in': distance <= near.km ? '' : undefined,
      style: { transitionDelay: `${Math.min(distance, 160) * WAVE}ms` },
    };
  };

  const pick = (event) => {
    if (!places) return;
    const box = event.currentTarget.getBoundingClientRect();
    const point = fromMap({
      x: ((event.clientX - box.left) / box.width) * MAP.width,
      y: ((event.clientY - box.top) / box.height) * MAP.height,
    });
    // Лише міста: влучити пальцем у маленьке село неможливо
    const town = places
      .slice(0, 400)
      .reduce((best, place) => (distanceKm(place, point) < distanceKm(best, point) ? place : best));
    if (distanceKm(town, point) < 45) onPick(town);
  };

  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={near ? `Мапа Чехії: ${near.name} і ${near.km} км навколо` : 'Мапа Чехії з містами, де є вакансії'}
      onClick={pick}
      className="near-map block w-full cursor-pointer"
      data-active={near ? '' : undefined}
    >
      {dots.map((dot) => (
        <circle key={`${dot.x}:${dot.y}`} cx={dot.x} cy={dot.y} r="5.4" className="near-map__dot" {...glow(dot)} />
      ))}

      {center && (
        <g key={near.name} transform={`translate(${center.x} ${center.y})`}>
          <circle r="1" className="near-map__zone" style={{ transform: `scale(${kmOnMap(near.km)})` }} />
          <circle r="1" className="near-map__wave" style={{ '--reach': kmOnMap(near.km) }} />
        </g>
      )}

      {spots.map((spot) => (
        <circle
          key={`${spot.name}:${spot.rank}`}
          cx={spot.x}
          cy={spot.y}
          r={Math.min(25, 6 + Math.sqrt(spot.count) * 2)}
          className="near-map__spot"
          {...glow(spot)}
        />
      ))}

      {labels
        .filter(({ name }) => name !== near?.name)
        .map((place) => {
          const { x, y } = toMap(place);
          return (
            <text key={place.name} x={x} y={y - 34} textAnchor="middle" className="near-map__label">
              {place.name}
            </text>
          );
        })}

      {center && (
        <g transform={`translate(${center.x} ${center.y})`}>
          <g className="near-map__me">
            <circle r="21" fill="#fff" fillOpacity="0.28" />
            <circle r="13" fill="#fff" />
            <circle r="7.5" fill="#047857" />
          </g>
        </g>
      )}
    </svg>
  );
}

export default NearbyMap;
