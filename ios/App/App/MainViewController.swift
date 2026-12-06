import UIKit
import Capacitor

/// 讓 App 內建的外掛（Game Center）註冊到 Capacitor。
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(GameCenterPlugin())
    }
}
