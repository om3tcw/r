import { hasMutedUserLinks, muteUserLinks } from "../chat_modules/muteUserLinks.js";

class MessageSocketTap {
  constructor() {
    this.chatMsgSocketTapFunctions = [];
  }

  addTap(fn) {
    this.chatMsgSocketTapFunctions.push(fn);
    this.runTapForExistingMessages(fn);
  }

  runTapForExistingMessages(fn) {
    $('#messagebuffer [class|="chat-msg"]').each(async (index, element) => {
      const $jqElement = $(element); 
      const $messageElement = $jqElement.children().last();  
      fn($messageElement);
    })
  }

  unsubscribe(fn) {
    this.chatMsgSocketTapFunctions = this.chatMsgSocketTapFunctions.filter(fnObserved => fnObserved !== fn);
  }

  isItServerMessage($messageElement) {
    if ($messageElement.attr('class') === 'server-whisper' ) {
      return true;
    }
  }

  changeDOMMessageElement($messageElement) {
    if (!this.isItServerMessage($messageElement)) {
      muteUserLinks($messageElement);
      for (const func of this.chatMsgSocketTapFunctions) {
        func($messageElement);
      }
    }
  }
}

export const MESSAGE_PROCESSOR = new MessageSocketTap();

if (hasMutedUserLinks()) {
  MESSAGE_PROCESSOR.runTapForExistingMessages(muteUserLinks);
}

socket.on("chatMsg", () => {
  let $messageElement = fetchLastChatElement();
  MESSAGE_PROCESSOR.changeDOMMessageElement($messageElement)
});
