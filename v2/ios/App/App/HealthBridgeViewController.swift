import UIKit
import Capacitor

class HealthBridgeViewController: CAPBridgeViewController {
    fileprivate var valebrumeActive = false
    fileprivate var valebrumeFullscreen = false
    private var previousOrientation: UIInterfaceOrientationMask?

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(HealthStepsPlugin())
        bridge?.registerPluginInstance(ValebrumeDisplayPlugin())
    }

    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        valebrumeActive ? .landscape : super.supportedInterfaceOrientations
    }

    override var prefersStatusBarHidden: Bool {
        valebrumeFullscreen || super.prefersStatusBarHidden
    }

    override var prefersHomeIndicatorAutoHidden: Bool {
        valebrumeFullscreen || super.prefersHomeIndicatorAutoHidden
    }

    fileprivate func setValebrumeDisplay(_ active: Bool) {
        guard active != valebrumeActive else { return }
        let scene = view.window?.windowScene
        if active {
            switch scene?.interfaceOrientation {
            case .landscapeLeft: previousOrientation = .landscapeLeft
            case .landscapeRight: previousOrientation = .landscapeRight
            case .portraitUpsideDown: previousOrientation = .portraitUpsideDown
            default: previousOrientation = .portrait
            }
        }
        valebrumeActive = active
        setValebrumeFullscreen(active)
        if #available(iOS 16.0, *) {
            setNeedsUpdateOfSupportedInterfaceOrientations()
            let mask = active ? .landscape : (previousOrientation ?? .portrait)
            scene?.requestGeometryUpdate(.iOS(interfaceOrientations: mask))
        }
        if !active { previousOrientation = nil }
    }

    fileprivate func setValebrumeFullscreen(_ active: Bool) {
        valebrumeFullscreen = valebrumeActive && active
        setNeedsStatusBarAppearanceUpdate()
        setNeedsUpdateOfHomeIndicatorAutoHidden()
    }
}

@objc(ValebrumeDisplayPlugin)
final class ValebrumeDisplayPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ValebrumeDisplayPlugin"
    let jsName = "ValebrumeDisplay"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "enter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "exit", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "fullscreen", returnType: CAPPluginReturnPromise)
    ]

    @objc func enter(_ call: CAPPluginCall) {
        update(call, active: true)
    }

    @objc func exit(_ call: CAPPluginCall) {
        update(call, active: false)
    }

    @objc func fullscreen(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            (self.bridge?.viewController as? HealthBridgeViewController)?.setValebrumeFullscreen(call.getBool("active") ?? true)
            call.resolve()
        }
    }

    private func update(_ call: CAPPluginCall, active: Bool) {
        DispatchQueue.main.async {
            guard let controller = self.bridge?.viewController as? HealthBridgeViewController else {
                call.reject("Vue de Valebrume indisponible")
                return
            }
            controller.setValebrumeDisplay(active)
            call.resolve()
        }
    }
}
