import SwiftUI

func gate() {
    if #available(iOS 16, *) {}
    if #available(iOS 16.4, *) {}
    if #available(iOS 17.0, *) {}
    if #available(iOS 17.1, *) {}
    if #available(iOS 18, *) {}
    if #available(macOS 13, *) {}
    if #available(iOS 27.0, *) {}
}

@available(iOS 15.0, *)
struct Old {}

@available(iOS 18.0, *)
struct New {}
