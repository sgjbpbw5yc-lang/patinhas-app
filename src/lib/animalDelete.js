// Excluir animal (Protetor). Excluir apaga também matches, chats e swipes (FK ON DELETE CASCADE).
// Por segurança, animal disponível com interessados ativos NÃO pode ser excluído: o abrigo
// precisa recusar/encerrar os pedidos antes (ninguém perde conversa sem aviso).
export function deleteBlockedReason(animal, interested = 0) {
  if (animal?.status === "available" && interested > 0) {
    return interested === 1
      ? "Há 1 pedido de adoção ativo. Recuse ou encerre o pedido antes de excluir."
      : `Há ${interested} pedidos de adoção ativos. Recuse ou encerre os pedidos antes de excluir.`;
  }
  return "";
}

export function deleteWarning(animal) {
  const base = "Esta ação não pode ser desfeita. A ficha, as conversas e o histórico de interessados serão apagados.";
  return animal?.status === "adopted"
    ? `${base} A foto e a história do novo lar também deixam de aparecer.`
    : base;
}
