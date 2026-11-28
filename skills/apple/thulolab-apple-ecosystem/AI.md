# AI: on device, Private Cloud Compute, Core AI

Verified from the iPhoneOS 27.2 SDK interfaces, Apple's Private Cloud Compute page and WWDC26 sessions 241 and 319 (fetched 2026-11-28), as of 2026-11-28, Xcode 27.2 (27B52). CHECK marks a fact to read at use time. Code samples typecheck against the 27.2 SDK in Swift 6 mode.

## Every AI feature must

1. **Start on device.** `SystemLanguageModel` (Foundation Models, iOS 26) is free, offline and private, and needs an Apple Intelligence device. In the SDK it is unavailable on watchOS. Apple's advice: evaluate on device first and move to Private Cloud Compute only when quality needs it.
2. **Read availability every time and hide or explain the feature** when it is not `.available`. The unavailable reasons are `.deviceNotEligible`, `.appleIntelligenceNotEnabled` and `.modelNotReady` (the model may still be downloading).
3. **Ship a non-AI path.** The feature still works, or is hidden, when no model answers.
4. **Read the context size at runtime** (`contextSize`, `tokenCount(for:)`). WWDC26 gave 4096 tokens on iOS 26.0 and 8192 on newer devices on 27.0, and 32768 on Private Cloud Compute. Hard-coded numbers go stale. CHECK: read `contextSize` at runtime and do not cache these numbers.
5. **Expect the model to change under you.** You cannot choose the on-device variant, and an OS update changes behavior. Keep prompts versioned and re-run the evaluation set after every OS update.
6. **Handle failure as data.** `LanguageModelError` carries cases such as context exceeded, rate limited, guardrail violation, refusal and unsupported language. The enum is non-exhaustive, so match the cases you handle with `if case` and treat the rest as "show the fallback".
7. **Evaluate before shipping.** Xcode 27 ships `Evaluations.framework` (test side only, under the platform's developer frameworks) with `EvaluationTrait`, `ModelJudgeEvaluator` and `ToolCallEvaluator` for Swift Testing. CHECK the current API: `grep -rhoE "(struct|protocol) [A-Za-z]*(Trait|Evaluator)[A-Za-z]*" <Evaluations.framework swiftinterface>` (path in SKILL.md).
8. **Disclose data flow** to the person and in the privacy label when anything leaves the device (guideline 5.1.2(i) names third-party AI). A model that is wrong sometimes needs a confidence signal or a second check, never sole authority.
9. **Treat third-party providers as separate.** Models behind the `LanguageModel` protocol from other vendors bill separately and fall outside the free Private Cloud Compute offer.

```swift
import Foundation
import FoundationModels

struct AIFacts: Equatable, Sendable {
    var onDevice: OnDevice
    var cloud: Cloud
    var studioAllowsCloud: Bool

    enum OnDevice: Equatable, Sendable {
        case available
        case deviceNotEligible
        case appleIntelligenceNotEnabled
        case modelNotReady
    }

    enum Cloud: Equatable, Sendable {
        case available
        case unavailable
        case quotaReached(resetDate: Date?)
    }
}

enum AIEngine: Equatable, Sendable {
    case privateCloud
    case onDevice
    case noModel
}

enum AIRouting {
    static func choose(_ facts: AIFacts, needsLongContext: Bool) -> AIEngine {
        let cloudUsable = facts.studioAllowsCloud && facts.cloud == .available
        let deviceUsable = facts.onDevice == .available
        if needsLongContext && cloudUsable { return .privateCloud }
        if deviceUsable { return .onDevice }
        if cloudUsable { return .privateCloud }
        return .noModel
    }
}

enum AIProbe {
    static func read(studioAllowsCloud: Bool) -> AIFacts {
        AIFacts(onDevice: onDevice(), cloud: studioAllowsCloud ? cloud() : .unavailable, studioAllowsCloud: studioAllowsCloud)
    }

    private static func onDevice() -> AIFacts.OnDevice {
        let availability = SystemLanguageModel.default.availability
        if availability == .available { return .available }
        if availability == .unavailable(.appleIntelligenceNotEnabled) { return .appleIntelligenceNotEnabled }
        if availability == .unavailable(.modelNotReady) { return .modelNotReady }
        return .deviceNotEligible
    }

    private static func cloud() -> AIFacts.Cloud {
        let model = PrivateCloudComputeLanguageModel()
        guard model.availability == .available else { return .unavailable }
        let quota = model.quotaUsage
        if quota.isLimitReached { return .quotaReached(resetDate: quota.resetDate) }
        return .available
    }
}

struct Summarizer {
    let instructions: String

    func summarize(_ text: String, engine: AIEngine) async throws -> String? {
        switch engine {
        case .noModel:
            return nil
        case .onDevice:
            return try await LanguageModelSession(instructions: instructions).respond(to: text).content
        case .privateCloud:
            do {
                let session = LanguageModelSession(model: PrivateCloudComputeLanguageModel(), instructions: instructions)
                return try await session.respond(to: text).content
            } catch let error as PrivateCloudComputeLanguageModel.Error {
                if case .quotaLimitReached = error {
                    return try await summarize(text, engine: .onDevice)
                }
                throw error
            }
        }
    }
}
```

The router is pure, so give it a table test over the four statuses. `studioAllowsCloud` is a shipped flag set only when the entitlement is in the provisioning profile (see below).

Done when the feature passes its evaluation set on device, the airplane-mode path shows the fallback, and a device with Apple Intelligence off shows the explanation.

## Private Cloud Compute

Class `PrivateCloudComputeLanguageModel` (iOS, macOS, visionOS and watchOS 27.0 in the SDK). It plugs into the same session: `LanguageModelSession(model: PrivateCloudComputeLanguageModel(), instructions:)`.

**The offer has three conditions, all required** (Apple's page, developer.apple.com/private-cloud-compute):

1. Enrolled in the App Store Small Business Program.
2. Fewer than 2 million first-time App Store downloads across any of your apps.
3. The Private Cloud Compute entitlement assigned to your account (`com.apple.developer.private-cloud-compute`, a managed entitlement you apply for on the developer website; iOS 27 and later).

What it gives: Apple Foundation Models on Private Cloud Compute with no cloud API cost, no token charges, no keys or authentication, and a 32K context. Apple adds that expanded access may come for a fee later. Installs during TestFlight or ad hoc testing are not counted as downloads. Availability follows where Apple Intelligence is available.

**Limits and failure modes:**

- Each person has a daily limit, higher with iCloud+, counted against their iCloud account. Apple publishes no numbers. The SDK exposes `quotaUsage` with `isLimitReached`, `status` (`belowLimit` with `isApproachingLimit`, or `limitReached`), `resetDate` and a `limitIncreaseSuggestion` with `show()`. Errors include `.quotaLimitReached`, `.networkFailure` and `.serviceUnavailable`.
- It needs the network. The sample falls back to on device on a quota error.
- Without the entitlement the app dies with a fatal error on the first prompt. Creating the model only logs a warning and `availability` still reports `.available`. So availability cannot protect you: gate on a shipped flag, and test a Release build signed like the store build.
- Guardrails on Private Cloud Compute are not configurable. On-device guardrails are.
- CHECK before relying on it: whether the API is still beta, the exact regional list and any published daily limits, on Apple's page and the Foundation Models release notes.

**The studio shares one budget.** Condition 2 counts every app on the account, so all studio apps draw on the same 2 million. Keep a ledger in the repo's docs: total first-time downloads from App Store Connect analytics across all apps, updated at each release. House trigger (not Apple's number): start the migration plan at 1.5 million. Past 2 million, or on leaving the program, Apple notifies the developer, who must migrate to another solution within 6 months. Keep the on-device path or a bring-your-own provider ready so the feature degrades instead of breaking.

## Core AI (your own model)

Framework `CoreAI` (iOS 27.0, in the SDK): run a model you ship on Apple silicon. Use it for open-source LLMs, vision and audio models. Stay on Core ML for decision trees and tabular work.

- Types include `AIModel`, `AIModelAsset`, `InferenceFunction`, `NDArray`, `AIModelCache` and `ComputeUnitKind`. The format is `.aimodel`, converted with Apple's Core AI PyTorch Extensions and built with `coreai-build`. Apple's open-source recipes live at github.com/apple/coreai-models.
- Install the Metal Toolchain (Xcode Settings, Components, Other Components) or builds fail with "missing Metal compiler".
- Background inference needs `com.apple.developer.background-tasks.continued-processing.inference`.
- A Core AI model can sit behind a `LanguageModelSession` through an adapter. CHECK Apple's page "Running a Core AI model in a Foundation Models session" for the current type names.
- Ship large models through Background Assets, not the bundle, and disclose the download size (see [TARGETS.md](TARGETS.md)).

## Rules from the research

- Check the facts of this file against the SDK when Xcode changes: `xcrun --sdk iphoneos --show-sdk-path`, then grep the `FoundationModels` and `CoreAI` swiftinterface files. Training data predates most of these APIs.
- Image Playground's `ImageCreator` is deprecated in 27.0. Use the `imagePlaygroundSheet` system sheet.
- Foundation Models can call Vision tools (`OCRTool`, `BarcodeReaderTool`) in iOS 27. Check the names in the SDK before use.
