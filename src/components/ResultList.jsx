import { CARD_FOR } from "./cards/ResultCards";

export default function ResultList({ sourceKey, items, savedUrls, onToggleSave }) {
  const Card = CARD_FOR[sourceKey];
  return (
    <ul className={`results results--${sourceKey}`}>
      {items.map((item) => (
        <li key={item.url || item.title}>
          <Card item={item} saved={savedUrls.has(item.url)} onToggleSave={() => onToggleSave(sourceKey, item)} />
        </li>
      ))}
    </ul>
  );
}
