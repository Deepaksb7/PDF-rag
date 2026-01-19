import ChatComponent from "./components/chat";
import FileUploadComponents from "./components/file-upload";


export default function Home() {
  return <div>
    <div className="min-h-screen w-screen flex">
      <div className="w-[30%] min-h-screen p-4 flex justify-center items-center">
        <FileUploadComponents/>
      </div>
      <div className="w-[70%] min-h-screen border-l-2">
        <ChatComponent/>
      </div>
    </div>
  </div>
}
