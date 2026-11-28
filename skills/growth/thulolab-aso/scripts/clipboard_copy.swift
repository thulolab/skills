import AppKit
import Foundation

guard CommandLine.arguments.count >= 3 else {
    FileHandle.standardError.write(Data("Usage: clipboard_copy <plain_text> <html_text>\n".utf8))
    exit(1)
}

let plain = CommandLine.arguments[1]
let html = CommandLine.arguments[2]

let pasteboard = NSPasteboard.general
pasteboard.clearContents()

let item = NSPasteboardItem()
item.setString(plain, forType: .string)

if let htmlData = html.data(using: .utf8),
   let attributed = try? NSAttributedString(
       data: htmlData,
       options: [
           .documentType: NSAttributedString.DocumentType.html,
           .characterEncoding: String.Encoding.utf8.rawValue,
       ],
       documentAttributes: nil
   ),
   let rtfData = try? attributed.data(
       from: NSRange(location: 0, length: attributed.length),
       documentAttributes: [.documentType: NSAttributedString.DocumentType.rtf]
   ) {
    item.setData(rtfData, forType: .rtf)
    item.setString(html, forType: .html)
}

pasteboard.writeObjects([item])
