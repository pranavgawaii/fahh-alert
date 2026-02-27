import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

let audioPanel: vscode.WebviewPanel | undefined;
let lastErrorCount = 0;
let debounceHandle: NodeJS.Timeout | undefined;
let startupHandle: NodeJS.Timeout | undefined;

function getCurrentErrorCount(): number {
  let count = 0;
  for (const doc of vscode.workspace.textDocuments) {
    const diagnostics = vscode.languages.getDiagnostics(doc.uri);
    for (const diagnostic of diagnostics) {
      if (diagnostic.severity === vscode.DiagnosticSeverity.Error) {
        count += 1;
      }
    }
  }
  return count;
}

function playFahh(panel: vscode.WebviewPanel): void {
  const config = vscode.workspace.getConfiguration('fahhAlert');
  const enabled = config.get<boolean>('enabled', true);
  if (!enabled) {
    console.log('[FahhAlert] Sound disabled in settings.');
    return;
  }
  const volume = config.get<number>('volume', 1.0);
  panel.webview.postMessage({ command: 'playSound', volume });
}

export function activate(context: vscode.ExtensionContext): void {
  const soundsRoot = vscode.Uri.joinPath(context.extensionUri, 'sounds');

  audioPanel = vscode.window.createWebviewPanel(
    'fahhAudio',
    'FahhAlert Audio',
    { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
    {
      enableScripts: true,
      localResourceRoots: [soundsRoot],
      retainContextWhenHidden: true,
    }
  );

  context.subscriptions.push(audioPanel);

  const panelDisposeDisposable = audioPanel.onDidDispose(() => {
    audioPanel = undefined;
  });
  context.subscriptions.push(panelDisposeDisposable);

  const htmlPath = path.join(context.extensionPath, 'media', 'audioPlayer.html');
  const rawHtml = fs.readFileSync(htmlPath, 'utf8');
  const soundFileUri = vscode.Uri.joinPath(soundsRoot, 'fahh.mp3');
  const soundWebviewUri = audioPanel.webview.asWebviewUri(soundFileUri);
  audioPanel.webview.html = rawHtml.replace('__SOUND_URI__', soundWebviewUri.toString());
  console.log('[FahhAlert] Webview initialized with sound URI:', soundWebviewUri.toString());

  const toggleCommand = vscode.commands.registerCommand('fahhAlert.toggle', async () => {
    const config = vscode.workspace.getConfiguration('fahhAlert');
    const enabled = config.get<boolean>('enabled', true);
    const nextEnabled = !enabled;
    await config.update('enabled', nextEnabled, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage(nextEnabled ? 'FahhAlert 🔊 ON' : 'FahhAlert 🔇 OFF');
  });
  context.subscriptions.push(toggleCommand);

  const setVolumeCommand = vscode.commands.registerCommand('fahhAlert.setVolume', async () => {
    const input = await vscode.window.showInputBox({
      prompt: 'Set FahhAlert volume (0.0 to 1.0)',
      validateInput: (value) => {
        const parsed = Number(value);
        if (Number.isNaN(parsed) || parsed < 0 || parsed > 1) {
          return 'Volume must be a number between 0 and 1.';
        }
        return undefined;
      },
    });

    if (input === undefined) {
      return;
    }

    const volume = Number(input);
    const config = vscode.workspace.getConfiguration('fahhAlert');
    await config.update('volume', volume, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage(`FahhAlert volume set to ${volume}`);
  });
  context.subscriptions.push(setVolumeCommand);

  const debounceDisposable = {
    dispose: () => {
      if (debounceHandle) {
        clearTimeout(debounceHandle);
      }
    },
  };
  context.subscriptions.push(debounceDisposable);

  startupHandle = setTimeout(() => {
    lastErrorCount = getCurrentErrorCount();
    console.log('[FahhAlert] Baseline error count set to', lastErrorCount);

    const diagnosticsDisposable = vscode.languages.onDidChangeDiagnostics(() => {
      if (debounceHandle) {
        clearTimeout(debounceHandle);
      }
      debounceHandle = setTimeout(() => {
        const totalErrors = getCurrentErrorCount();
        console.log('[FahhAlert] Diagnostics changed. Total errors:', totalErrors, 'Last:', lastErrorCount);
        if (totalErrors > lastErrorCount && audioPanel) {
          console.log('[FahhAlert] New error detected. Playing sound.');
          playFahh(audioPanel);
        }
        lastErrorCount = totalErrors;
      }, 1500);
    });

    context.subscriptions.push(diagnosticsDisposable);
  }, 3000);

  const startupDisposable = {
    dispose: () => {
      if (startupHandle) {
        clearTimeout(startupHandle);
      }
    },
  };
  context.subscriptions.push(startupDisposable);
}

export function deactivate(): void {
  if (audioPanel) {
    audioPanel.dispose();
    audioPanel = undefined;
  }
}
