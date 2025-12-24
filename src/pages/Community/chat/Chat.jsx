import React from "react";

import "./Chat.css"
import ChatHeader from "./ChatHeader"
import ChatMessages from "./ChatMessages"
import ChatInput from "./ChatInput"

export default function Chat () {
    return (
        <div className="chat" > 
        <ChatHeader />
        <ChatMessages />
        <ChatInput />
        </div>
    );
}