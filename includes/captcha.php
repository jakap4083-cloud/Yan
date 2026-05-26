<?php
// Simple mathematical server-side calculation captcha generator

require_once __DIR__ . '/session.php';

/**
 * Generate a random math addition captcha and store answer in session
 * @return string the equation expression e.g. "12 + 5 = ?"
 */
function generateCaptcha() {
    $num1 = rand(3, 15);
    $num2 = rand(2, 12);
    $operator = rand(0, 1) ? '+' : 'x';
    
    if ($operator === '+') {
        $answer = $num1 + $num2;
    } else {
        $answer = $num1 * $num2;
    }
    
    $_SESSION['captcha_answer'] = $answer;
    return "$num1 $operator $num2";
}

/**
 * Validate captcha answer
 * @param int|string $userAnswer
 * @return bool
 */
function validateCaptcha($userAnswer) {
    if (!isset($_SESSION['captcha_answer'])) {
        return false;
    }
    $isValid = ((int)$userAnswer === (int)$_SESSION['captcha_answer']);
    // Clear once validated to avoid replay
    unset($_SESSION['captcha_answer']);
    return $isValid;
}
