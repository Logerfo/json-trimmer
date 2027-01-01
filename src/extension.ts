import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
    context.subscriptions.push(vscode.commands.registerTextEditorCommand("json-trimmer.trim", trim));

    context.subscriptions.push(
        vscode.workspace.onWillSaveTextDocument((event) => {
            if (!vscode.workspace.getConfiguration("json-trimmer").get("trimOnSave", false)) {
                return;
            }

            const document = event.document;
            if (document.languageId !== "json" && document.languageId !== "jsonc") {
                return;
            }

            const editor = vscode.window.activeTextEditor;
            if (!editor || editor.document !== document) {
                return;
            }

            const edits = computeTrims(document);
            if (edits.length > 0) {
                event.waitUntil(Promise.resolve(edits));
            }
        })
    );
}

const e = /(,)(?=\s*?[\}\]])|".*?"/g;

function computeTrims(document: vscode.TextDocument): vscode.TextEdit[] {
    const text = document.getText();
    const edits: vscode.TextEdit[] = [];
    let match: RegExpExecArray;
    while ((match = e.exec(text)) != null) {
        const group1 = match[1];
        if (group1) {
            const position = document.positionAt(match.index);
            edits.push(vscode.TextEdit.delete(new vscode.Range(position, position.translate(0, 1))));
        }
    }
    return edits;
}

async function trim(args) {
    const editor = vscode.window.activeTextEditor;
    if (editor) {
        await editor.edit(builder => {
            const edits = computeTrims(editor.document);
            for (const edit of edits) {
                builder.delete(edit.range);
            }
        });
    }
}

// this method is called when your extension is deactivated
export function deactivate() {
}
