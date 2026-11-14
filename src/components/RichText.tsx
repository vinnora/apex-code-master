export default function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split("\n\n").map((para, i) => (
        <p key={i}>
          {para.split("`").map((part, j) => (j % 2 ? <code key={j}>{part}</code> : <span key={j}>{part}</span>))}
        </p>
      ))}
    </>
  );
}
