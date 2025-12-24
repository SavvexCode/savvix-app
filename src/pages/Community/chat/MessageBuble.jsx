export default function MessageBubble({ text, mine}) {
    return (
        <div className={`message ${mine ? "mine" : ""}`}>
             {text}
            </div>
    );
}