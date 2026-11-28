func suppressed() {
    let maybe: Int? = nil
    let value = maybe! // ast-grep-ignore
    print("x") // ast-grep-ignore: no-print
}
