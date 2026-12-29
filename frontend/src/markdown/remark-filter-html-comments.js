function removeHtmlComments(node) {
  if (!Array.isArray(node.children)) return;
  node.children = node.children.filter((child) => {
    if (child.type === 'html') {
      child.value = child.value.replace(/<!--[\s\S]*?-->/g, '');
      return child.value.trim().length > 0;
    }
    removeHtmlComments(child);
    return true;
  });
}

export default function remarkFilterHtmlComments() {
  return removeHtmlComments;
}
