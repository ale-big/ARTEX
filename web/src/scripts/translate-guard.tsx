/**
 * Guards React against in-page translation extensions (Google Translate and the
 * like). Those extensions wrap text nodes in <font> elements and relocate them,
 * so when React later removes or reorders a node it finds the DOM tree is not
 * what it expects and `removeChild` / `insertBefore` throw a NotFoundError,
 * which bubbles up to the error boundary ("Não foi possível carregar esta
 * página") on the next client-side navigation.
 *
 * The fix (React issue #11538): make those two DOM operations no-op instead of
 * throwing when the node was moved out from under React. Translation keeps
 * working; navigation stops crashing.
 *
 * Runs in <head> before hydration so the patch is active before React mounts.
 */
export function TranslateGuardScript() {
  const code = `
    (function () {
      if (typeof Node !== "function" || !Node.prototype) return;

      var originalRemoveChild = Node.prototype.removeChild;
      Node.prototype.removeChild = function (child) {
        if (child.parentNode !== this) {
          // A translation extension moved or replaced this node. Skip the
          // removal instead of throwing; React reconciles on the next pass.
          return child;
        }
        return originalRemoveChild.apply(this, arguments);
      };

      var originalInsertBefore = Node.prototype.insertBefore;
      Node.prototype.insertBefore = function (newNode, referenceNode) {
        if (referenceNode && referenceNode.parentNode !== this) {
          // The reference node was relocated by translation. Append instead of
          // throwing so the insert still lands in this parent.
          return this.appendChild(newNode);
        }
        return originalInsertBefore.apply(this, arguments);
      };
    })();
  `;

  /* biome-ignore lint/security/noDangerouslySetInnerHtml: required for pre-hydration boot script */
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
