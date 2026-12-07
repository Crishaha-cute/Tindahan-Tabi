<?php

namespace App;

enum TransactionType: string
{
    case Utang = 'UTANG';
    case Payment = 'PAYMENT';
}
