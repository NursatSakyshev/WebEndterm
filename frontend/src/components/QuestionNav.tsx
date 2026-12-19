interface Props {
  items: { state: "correct" | "wrong" | "answered" | "empty" }[];
  current: number;
  onSelect: (index: number) => void;
}

/** Row of numbered buttons; colour shows the state of each question. */
export default function QuestionNav({ items, current, onSelect }: Props) {
  return (
    <div className="qnav" role="tablist">
      {items.map((it, i) => (
        <button
          key={i}
          role="tab"
          aria-selected={i === current}
          className={`qnav__item qnav__item--${it.state} ${i === current ? "qnav__item--current" : ""}`}
          onClick={() => onSelect(i)}
        >
          {i + 1}
        </button>
      ))}
    </div>
  );
}
