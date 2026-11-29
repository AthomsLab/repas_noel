const BULBS = Array.from({ length: 18 }, (_, index) => index);

export function Garland() {
  return (
    <div className="garland" aria-hidden="true">
      {BULBS.map((bulb) => (
        <span key={bulb} className={`bulb bulb-${bulb % 4}`} />
      ))}
    </div>
  );
}
