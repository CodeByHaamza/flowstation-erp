<?php
declare(strict_types=1);

/* Une banque simulée : aucune vraie carte n'est lue. Tout client a 100 € et le code 1234. */

const CODE_DE_DEMONSTRATION = '1234';
const SOLDE_DE_DEMONSTRATION = 100.0;

/** Rend le plafond autorisé. */
function autorisation_bancaire(string $code, float $montant = 0.0): float
{
    if ($code !== CODE_DE_DEMONSTRATION) {
        throw new Refus('Code incorrect.', 403, 'code');
    }
    if ($montant > SOLDE_DE_DEMONSTRATION) {
        throw new Refus('Fonds insuffisants.', 422, 'solde');
    }
    return SOLDE_DE_DEMONSTRATION;
}
