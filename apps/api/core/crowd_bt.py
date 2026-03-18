"""Crowd-BT pairwise ranking. Paper: http://people.stern.nyu.edu/xchen3/images/crowd_pairwise.pdf"""
from numpy import exp, log
from scipy.special import betaln, psi

GAMMA = 0.1; LAMBDA = 1.0; KAPPA = 0.0001
MU_PRIOR = 0.0; SIGMA_SQ_PRIOR = 1.0
ALPHA_PRIOR = 10.0; BETA_PRIOR = 1.0; EPSILON = 0.25


def divergence_gaussian(mu_1, sigma_sq_1, mu_2, sigma_sq_2):
    ratio = sigma_sq_1 / sigma_sq_2
    return (mu_1 - mu_2) ** 2 / (2 * sigma_sq_2) + (ratio - 1 - log(ratio)) / 2


def divergence_beta(alpha_1, beta_1, alpha_2, beta_2):
    return (betaln(alpha_2, beta_2) - betaln(alpha_1, beta_1)
            + (alpha_1 - alpha_2) * psi(alpha_1) + (beta_1 - beta_2) * psi(beta_1)
            + (alpha_2 - alpha_1 + beta_2 - beta_1) * psi(alpha_1 + beta_1))


def _updated_mus(alpha, beta, mu_w, sq_w, mu_l, sq_l):
    mult = (alpha * exp(mu_w)) / (alpha * exp(mu_w) + beta * exp(mu_l)) - exp(mu_w) / (exp(mu_w) + exp(mu_l))
    return mu_w + sq_w * mult, mu_l - sq_l * mult


def _updated_sigma_sqs(alpha, beta, mu_w, sq_w, mu_l, sq_l):
    mult = ((alpha * exp(mu_w) * beta * exp(mu_l)) / (alpha * exp(mu_w) + beta * exp(mu_l)) ** 2
            - (exp(mu_w) * exp(mu_l)) / (exp(mu_w) + exp(mu_l)) ** 2)
    return sq_w * max(1 + sq_w * mult, KAPPA), sq_l * max(1 + sq_l * mult, KAPPA)


def _updated_annotator(alpha, beta, mu_w, sq_w, mu_l, sq_l):
    c_1 = (exp(mu_w) / (exp(mu_w) + exp(mu_l))
           + 0.5 * (sq_w + sq_l) * (exp(mu_w) * exp(mu_l) * (exp(mu_l) - exp(mu_w)))
           / (exp(mu_w) + exp(mu_l)) ** 3)
    c_2 = 1 - c_1
    c = (c_1 * alpha + c_2 * beta) / (alpha + beta)
    expt = (c_1 * (alpha + 1) * alpha + c_2 * alpha * beta) / (c * (alpha + beta + 1) * (alpha + beta))
    expt_sq = (c_1 * (alpha + 2) * (alpha + 1) * alpha + c_2 * (alpha + 1) * alpha * beta) / (c * (alpha + beta + 2) * (alpha + beta + 1) * (alpha + beta))
    variance = expt_sq - expt ** 2
    return ((expt - expt_sq) * expt) / variance, (expt - expt_sq) * (1 - expt) / variance, c


def update(alpha, beta, mu_w, sq_w, mu_l, sq_l):
    ua, ub, _ = _updated_annotator(alpha, beta, mu_w, sq_w, mu_l, sq_l)
    um_w, um_l = _updated_mus(alpha, beta, mu_w, sq_w, mu_l, sq_l)
    us_w, us_l = _updated_sigma_sqs(alpha, beta, mu_w, sq_w, mu_l, sq_l)
    return ua, ub, um_w, us_w, um_l, us_l


def expected_information_gain(alpha, beta, mu_a, sq_a, mu_b, sq_b):
    a1, b1, c = _updated_annotator(alpha, beta, mu_a, sq_a, mu_b, sq_b)
    ma1, mb1 = _updated_mus(alpha, beta, mu_a, sq_a, mu_b, sq_b)
    sa1, sb1 = _updated_sigma_sqs(alpha, beta, mu_a, sq_a, mu_b, sq_b)
    a2, b2, _ = _updated_annotator(alpha, beta, mu_b, sq_b, mu_a, sq_a)
    mb2, ma2 = _updated_mus(alpha, beta, mu_b, sq_b, mu_a, sq_a)
    sb2, sa2 = _updated_sigma_sqs(alpha, beta, mu_b, sq_b, mu_a, sq_a)
    return (c * (divergence_gaussian(ma1, sa1, mu_a, sq_a) + divergence_gaussian(mb1, sb1, mu_b, sq_b) + GAMMA * divergence_beta(a1, b1, alpha, beta))
            + (1 - c) * (divergence_gaussian(ma2, sa2, mu_a, sq_a) + divergence_gaussian(mb2, sb2, mu_b, sq_b) + GAMMA * divergence_beta(a2, b2, alpha, beta)))
