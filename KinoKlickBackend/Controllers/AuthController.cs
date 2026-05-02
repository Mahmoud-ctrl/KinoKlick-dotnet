using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.IdentityModel.Tokens.Jwt;
using KinoklickBackend.Services;

namespace KinoklickBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto registerDto)
        {
            // Basic validation
            if (string.IsNullOrWhiteSpace(registerDto.Username) || 
                string.IsNullOrWhiteSpace(registerDto.Email) || 
                string.IsNullOrWhiteSpace(registerDto.Password))
            {
                return BadRequest(new { message = "All fields are required" });
            }

            if (registerDto.Password.Length < 6)
            {
                return BadRequest(new { message = "Password must be at least 6 characters" });
            }

            var user = await _authService.Register(
                registerDto.Username, 
                registerDto.Email, 
                registerDto.Password
            );

            if (user == null)
            {
                return BadRequest(new { message = "Username or email already exists" });
            }

            var token = _authService.GenerateJwtToken(user);

            return Ok(new AuthResponseDto
            {
                Token = token,
                Username = user.Username,
                Email = user.Email
            });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto loginDto)
        {
            if (string.IsNullOrWhiteSpace(loginDto.Username) || 
                string.IsNullOrWhiteSpace(loginDto.Password))
            {
                return BadRequest(new { message = "Username and password are required" });
            }

            var user = await _authService.Login(loginDto.Username, loginDto.Password);

            if (user == null)
            {
                return Unauthorized(new { message = "Invalid username or password" });
            }

            var token = _authService.GenerateJwtToken(user);

            return Ok(new AuthResponseDto
            {
                Token = token,
                Username = user.Username,
                Email = user.Email
            });
        }

        [HttpPost("google-callback")]
        public async Task<IActionResult> GoogleCallback([FromBody] GoogleLoginDto googleDto)
        {
            try
            {
                // Decode Google JWT token (don't validate, Google already did)
                var handler = new JwtSecurityTokenHandler();
                var jsonToken = handler.ReadToken(googleDto.Credential) as JwtSecurityToken;

                if (jsonToken == null)
                {
                    return BadRequest(new { message = "Invalid Google token" });
                }

                var email = jsonToken.Claims.FirstOrDefault(c => c.Type == "email")?.Value;
                var name = jsonToken.Claims.FirstOrDefault(c => c.Type == "name")?.Value;

                if (string.IsNullOrEmpty(email))
                {
                    return BadRequest(new { message = "Could not retrieve email from Google" });
                }

                var username = name ?? email.Split('@')[0];
                var user = await _authService.GoogleLogin(email, username);

                if (user == null)
                {
                    return BadRequest(new { message = "Failed to create or retrieve user" });
                }

                var token = _authService.GenerateJwtToken(user);

                return Ok(new AuthResponseDto
                {
                    Token = token,
                    Username = user.Username,
                    Email = user.Email
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = $"Google login failed: {ex.Message}" });
            }
        }
    }
}