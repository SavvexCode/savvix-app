import MessageBubble from "./MessageBuble";

const demoMessages = [
    { id: 1, text: "welcome to chat", mine: false},
    {id: 2, text: "This feels clean already", mine: true},
];

export default function ChatMessages() {
    return(
    <div className="chat-messages"> 
        {demoMessages.map(msg => ( <messageBubble key={msg.id} {...msg} />))}
    </div>
    );
}